import crypto from 'node:crypto';
import {
  GoogleGenAI,
  Modality,
  type Content,
  type LiveServerMessage,
  type Session
} from '@google/genai';
import type {
  AtomState,
  ClientToServerMessage,
  ServerToClientMessage,
  UiContext
} from '@atom/shared';
import { ConnectorRegistry } from '../connectors/registry.js';
import { SystemConnector } from '../connectors/system.js';
import { AuditLogger } from '../utils/auditLog.js';
import type { GeminiHealthTracker } from './health.js';
import { getLiveModel, getLiveVoice, getTextModel } from './models.js';

// Gemini model names are chosen at startup from env (GEMINI_LIVE_MODEL /
// GEMINI_TEXT_MODEL) via ./models.ts; the defaults live there.

export class AtomSessionBridge {
  private readonly ai: GoogleGenAI | null;
  private liveSession: Session | null = null;
  private mode: 'live' | 'text' = 'text';
  private state: AtomState = 'idle';
  private uiContext: UiContext = { selectedItemIds: [], visibleCardSummaries: [] };
  private textHistory: Content[] = [];
  private currentAssistantChunkId: string | null = null;
  private currentAssistantText = '';
  private currentUserChunkId: string | null = null;
  private currentUserText = '';

  constructor(
    private readonly registry: ConnectorRegistry,
    private readonly systemConnector: SystemConnector,
    private readonly audit: AuditLogger,
    private readonly health: GeminiHealthTracker,
    private readonly send: (msg: ServerToClientMessage) => void
  ) {
    const apiKey = process.env.GEMINI_API_KEY;
    this.ai = apiKey ? new GoogleGenAI({ apiKey }) : null;
  }

  getRuntimeMeta(): { model: string; voiceActive: boolean } {
    return {
      model: this.mode === 'live' ? getLiveModel() : getTextModel(),
      voiceActive: this.liveSession !== null
    };
  }

  private emitState(next: AtomState): void {
    this.state = next;
    const g = this.health.getState();
    this.send({
      type: 'session.state',
      state: this.state,
      mode: this.mode,
      model: this.mode === 'live' ? getLiveModel() : getTextModel(),
      liveConnected: this.liveSession !== null,
      geminiStatus: g.status,
      geminiDetail: g.detail
    });
  }

  async handleMessage(msg: ClientToServerMessage): Promise<void> {
    switch (msg.type) {
      case 'ui.context': {
        this.uiContext = msg.uiContext;
        return;
      }
      case 'session.start': {
        this.uiContext = msg.uiContext;
        if (msg.mode === 'live') {
          await this.startLiveSession();
        } else {
          this.closeLiveSession();
          this.mode = 'text';
          this.emitState('idle');
        }
        return;
      }
      case 'audio.chunk': {
        if (!this.liveSession) return;
        this.liveSession.sendRealtimeInput({
          audio: {
            data: msg.pcmBase64,
            mimeType: `audio/pcm;rate=${msg.sampleRate || 16000}`
          }
        });
        if (this.state === 'idle') {
          this.emitState('listening');
        }
        return;
      }
      case 'barge_in': {
        this.send({ type: 'audio.interrupt' });
        this.finalizeAssistantTranscript();
        this.emitState(this.liveSession ? 'listening' : 'idle');
        return;
      }
      case 'text.turn': {
        this.uiContext = msg.uiContext;
        await this.handleTextTurn(msg.text);
        return;
      }
      case 'proposal.decide': {
        await this.handleProposalDecision(msg.proposalId, msg.decision);
        return;
      }
    }
  }

  async startLiveSession(): Promise<void> {
    if (!this.ai) {
      this.send({
        type: 'error',
        message: 'GEMINI_API_KEY is not set in environment variables.',
        recoverable: true
      });
      this.mode = 'text';
      this.emitState('idle');
      return;
    }

    this.closeLiveSession();
    this.mode = 'live';
    this.emitState('thinking');

    try {
      const tools = this.registry.getActiveToolDeclarations();
      const session = await this.ai.live.connect({
        model: getLiveModel(),
        config: {
          responseModalities: [Modality.AUDIO],
          // Voice name comes from GEMINI_LIVE_VOICE; omitted when unset so the
          // API keeps its default voice.
          ...(getLiveVoice()
            ? { speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: getLiveVoice() } } } }
            : {}),
          systemInstruction: {
            parts: [{ text: this.systemConnector.buildSystemInstruction(this.uiContext) }]
          },
          tools: tools.length > 0 ? [{ functionDeclarations: tools }] : undefined,
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          realtimeInputConfig: {
            automaticActivityDetection: {
              prefixPaddingMs: 120,
              silenceDurationMs: 450
            }
          }
        },
        callbacks: {
          onopen: () => {
            this.health.markConnected(`Live connected (${getLiveModel()})`);
            this.emitState('listening');
          },
          onmessage: (serverMsg: LiveServerMessage) => {
            void this.onLiveServerMessage(serverMsg);
          },
          onerror: (err: ErrorEvent) => {
            this.health.markError(err.message || 'Live connection error');
            this.audit.log({
              correlationId: `live-err-${Date.now()}`,
              connectorId: 'system',
              action: 'gemini.live.error',
              status: 'ERROR',
              detail: { message: err.message }
            });
            this.send({
              type: 'error',
              message: `Gemini Live error: ${err.message || 'Connection issue'}. Switched to text fallback.`,
              recoverable: true
            });
            this.closeLiveSession();
            this.mode = 'text';
            this.emitState('idle');
          },
          onclose: () => {
            this.liveSession = null;
            if (this.mode === 'live') {
              this.mode = 'text';
              this.emitState('idle');
            }
          }
        }
      });

      this.liveSession = session;
      this.emitState('listening');
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.health.markError(message);
      this.audit.log({
        correlationId: `live-connect-${Date.now()}`,
        connectorId: 'system',
        action: 'gemini.live.connect',
        status: 'ERROR',
        detail: { message }
      });
      this.liveSession = null;
      this.mode = 'text';
      this.emitState('idle');
      this.send({
        type: 'error',
        message: `Could not connect Gemini Live (${message}). Text mode remains active.`,
        recoverable: true
      });
    }
  }

  private async onLiveServerMessage(msg: LiveServerMessage): Promise<void> {
    const content = msg.serverContent;

    if (content?.interrupted) {
      this.send({ type: 'audio.interrupt' });
      this.finalizeAssistantTranscript();
      this.emitState('listening');
    }

    if (content?.inputTranscription?.text) {
      if (!this.currentUserChunkId) {
        this.currentUserChunkId = `usr-${crypto.randomBytes(4).toString('hex')}`;
        this.currentUserText = '';
      }
      this.currentUserText += content.inputTranscription.text;
      this.send({
        type: 'transcript.chunk',
        chunk: {
          id: this.currentUserChunkId,
          role: 'user',
          phase: 'listening',
          text: this.currentUserText,
          timestamp: new Date().toISOString()
        }
      });
    }

    if (content?.outputTranscription?.text) {
      this.finalizeUserTranscript();
      if (!this.currentAssistantChunkId) {
        this.currentAssistantChunkId = `ast-${crypto.randomBytes(4).toString('hex')}`;
        this.currentAssistantText = '';
      }
      this.currentAssistantText += content.outputTranscription.text;
      this.send({
        type: 'transcript.chunk',
        chunk: {
          id: this.currentAssistantChunkId,
          role: 'assistant',
          phase: 'speaking',
          text: this.currentAssistantText,
          timestamp: new Date().toISOString()
        }
      });
    }

    if (content?.modelTurn?.parts) {
      this.finalizeUserTranscript();
      for (const part of content.modelTurn.parts) {
        if (part.inlineData?.data) {
          this.emitState('speaking');
          this.send({
            type: 'audio.delta',
            pcmBase64: part.inlineData.data,
            sampleRate: 24000
          });
        }
        // Note: In AUDIO response modality with outputAudioTranscription enabled,
        // modelTurn text parts are internal reasoning/thoughts (part.thought or scratchpad).
        // Spoken words arrive via content.outputTranscription.text above.
      }
    }

    if (msg.toolCall?.functionCalls && msg.toolCall.functionCalls.length > 0) {
      this.emitState('thinking');
      const correlationId = `turn-${crypto.randomBytes(4).toString('hex')}`;
      const functionResponses = [];
      let awaitingApproval = false;

      for (const call of msg.toolCall.functionCalls) {
        const name = call.name ?? '';
        const args = (call.args ?? {}) as Record<string, unknown>;
        const result = await this.registry.dispatchTool(name, args, {
          correlationId,
          uiContext: this.uiContext
        });

        if (result.status === 'OK' && result.cards) {
          this.send({ type: 'cards.upsert', cards: result.cards });
        } else if (result.status === 'PENDING_APPROVAL') {
          awaitingApproval = true;
          this.send({ type: 'proposal.pending', proposal: result.proposal });
          if (result.cards) {
            this.send({ type: 'cards.upsert', cards: result.cards });
          }
        }

        functionResponses.push({
          id: call.id,
          name,
          response:
            result.status === 'OK'
              ? (result.data as Record<string, unknown>)
              : result.status === 'PENDING_APPROVAL'
                ? {
                    status: 'PENDING_APPROVAL',
                    proposalId: result.proposal.proposalId,
                    summary: result.proposal.summary,
                    instruction:
                      'Tell the user clearly to review and approve/reject the confirmation card on screen.'
                  }
                : { error: result.message }
        });
      }

      this.liveSession?.sendToolResponse({ functionResponses });
      if (awaitingApproval) {
        this.emitState('awaiting_approval');
      }
    }

    if (content?.turnComplete) {
      this.finalizeUserTranscript();
      this.finalizeAssistantTranscript();
      if (this.state !== 'awaiting_approval') {
        this.emitState(this.liveSession ? 'listening' : 'idle');
      }
    }
  }

  private finalizeUserTranscript(): void {
    if (this.currentUserChunkId && this.currentUserText) {
      this.send({
        type: 'transcript.chunk',
        chunk: {
          id: this.currentUserChunkId,
          role: 'user',
          phase: 'final',
          text: this.currentUserText,
          timestamp: new Date().toISOString()
        }
      });
    }
    this.currentUserChunkId = null;
    this.currentUserText = '';
  }

  private finalizeAssistantTranscript(): void {
    if (this.currentAssistantChunkId && this.currentAssistantText) {
      this.send({
        type: 'transcript.chunk',
        chunk: {
          id: this.currentAssistantChunkId,
          role: 'assistant',
          phase: 'final',
          text: this.currentAssistantText,
          timestamp: new Date().toISOString()
        }
      });
    }
    this.currentAssistantChunkId = null;
    this.currentAssistantText = '';
  }

  private formatContextualPrompt(rawText: string): string {
    const parts = [rawText.trim()];
    if (this.uiContext.focusedCardId || this.uiContext.selectedItemIds.length > 0) {
      parts.push(
        `\n[UI Context: focusedCardId=${this.uiContext.focusedCardId ?? 'none'}, selectedItemIds=${JSON.stringify(this.uiContext.selectedItemIds)}]`
      );
    }
    return parts.join('');
  }

  private async handleTextTurn(rawText: string): Promise<void> {
    const cleanText = rawText.trim();
    if (!cleanText) return;

    this.send({
      type: 'transcript.chunk',
      chunk: {
        id: `usr-${crypto.randomBytes(4).toString('hex')}`,
        role: 'user',
        phase: 'final',
        text: cleanText,
        timestamp: new Date().toISOString()
      }
    });

    const contextualText = this.formatContextualPrompt(cleanText);

    if (this.liveSession) {
      this.emitState('thinking');
      this.liveSession.sendClientContent({
        turns: [{ role: 'user', parts: [{ text: contextualText }] }],
        turnComplete: true
      });
      return;
    }

    if (!this.ai) {
      this.send({
        type: 'error',
        message: 'GEMINI_API_KEY is missing. Set GEMINI_API_KEY and restart the server.',
        recoverable: true
      });
      return;
    }

    this.emitState('thinking');
    this.textHistory.push({ role: 'user', parts: [{ text: contextualText }] });
    if (this.textHistory.length > 24) {
      this.textHistory = this.textHistory.slice(-24);
    }

    const correlationId = `txt-${crypto.randomBytes(4).toString('hex')}`;
    let awaitingApproval = false;

    try {
      const tools = this.registry.getActiveToolDeclarations();

      for (let hop = 0; hop < 5; hop++) {
        const response = await this.ai.models.generateContent({
          model: getTextModel(),
          contents: this.textHistory,
          config: {
            systemInstruction: this.systemConnector.buildSystemInstruction(this.uiContext),
            tools: tools.length > 0 ? [{ functionDeclarations: tools }] : undefined
          }
        });

        const candidateContent = response.candidates?.[0]?.content;
        if (candidateContent) {
          this.textHistory.push(candidateContent);
        }

        const calls = response.functionCalls;
        if (calls && calls.length > 0) {
          const responseParts = [];
          for (const call of calls) {
            const name = call.name ?? '';
            const args = (call.args ?? {}) as Record<string, unknown>;
            const result = await this.registry.dispatchTool(name, args, {
              correlationId,
              uiContext: this.uiContext
            });

            if (result.status === 'OK' && result.cards) {
              this.send({ type: 'cards.upsert', cards: result.cards });
            } else if (result.status === 'PENDING_APPROVAL') {
              awaitingApproval = true;
              this.send({ type: 'proposal.pending', proposal: result.proposal });
            }

            responseParts.push({
              functionResponse: {
                name,
                response:
                  result.status === 'OK'
                    ? (result.data as Record<string, unknown>)
                    : result.status === 'PENDING_APPROVAL'
                      ? {
                          status: 'PENDING_APPROVAL',
                          proposalId: result.proposal.proposalId,
                          summary: result.proposal.summary
                        }
                      : { error: result.message }
              }
            });
          }

          this.textHistory.push({ role: 'user', parts: responseParts });
          continue;
        }

        const replyText = response.text?.trim() || '(Done)';
        this.health.markConnected(`Verified (${getTextModel()})`);
        this.send({
          type: 'transcript.chunk',
          chunk: {
            id: `ast-${crypto.randomBytes(4).toString('hex')}`,
            role: 'assistant',
            phase: 'final',
            text: replyText,
            timestamp: new Date().toISOString()
          }
        });
        break;
      }

      this.emitState(awaitingApproval ? 'awaiting_approval' : 'idle');
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.health.markError(message);
      this.audit.log({
        correlationId,
        connectorId: 'system',
        action: 'gemini.text.turn',
        status: 'ERROR',
        detail: { message }
      });
      this.send({
        type: 'error',
        message: `Gemini request failed: ${message}`,
        recoverable: true
      });
      this.emitState('idle');
    }
  }

  private async handleProposalDecision(
    proposalId: string,
    decision: 'APPROVE' | 'REJECT'
  ): Promise<void> {
    try {
      const { proposal, result } = await this.registry.resolveProposal(
        proposalId,
        decision,
        `decide-${crypto.randomBytes(4).toString('hex')}`
      );

      this.send({
        type: 'proposal.resolved',
        proposalId,
        status: proposal.status,
        message:
          proposal.status === 'EXECUTED'
            ? `Executed: ${proposal.summary}`
            : proposal.status === 'REJECTED'
              ? `Cancelled: ${proposal.summary}`
              : `Status: ${proposal.status}`
      });

      if (result?.status === 'OK' && result.cards) {
        this.send({ type: 'cards.upsert', cards: result.cards });
      }

      this.emitState(this.liveSession ? 'listening' : 'idle');
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.send({ type: 'error', message, recoverable: true });
      this.emitState(this.liveSession ? 'listening' : 'idle');
    }
  }

  closeLiveSession(): void {
    if (this.liveSession) {
      try {
        this.liveSession.close();
      } catch {
        // ignore close error
      }
      this.liveSession = null;
    }
  }
}
