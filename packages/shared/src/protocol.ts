import type { ConnectorStatus, UiCard } from './cards.js';
import type { AtomState, TranscriptChunk, UiContext } from './context.js';
import type { PendingProposal, ProposalStatus } from './proposals.js';

export type ClientToServerMessage =
  | {
      type: 'session.start';
      mode: 'live' | 'text';
      uiContext: UiContext;
    }
  | {
      type: 'audio.chunk';
      pcmBase64: string;
      sampleRate: number;
    }
  | {
      type: 'text.turn';
      text: string;
      uiContext: UiContext;
    }
  | {
      type: 'ui.context';
      uiContext: UiContext;
    }
  | {
      type: 'proposal.decide';
      proposalId: string;
      decision: 'APPROVE' | 'REJECT';
    }
  | {
      type: 'barge_in';
    };

export type GeminiLinkStatus = 'connected' | 'unconfigured' | 'error';

export type ServerToClientMessage =
  | {
      type: 'session.state';
      state: AtomState;
      mode: 'live' | 'text';
      model: string;
      liveConnected: boolean;
      geminiStatus: GeminiLinkStatus;
      geminiDetail?: string;
    }
  | {
      type: 'transcript.chunk';
      chunk: TranscriptChunk;
    }
  | {
      type: 'audio.delta';
      pcmBase64: string;
      sampleRate: number;
    }
  | {
      type: 'audio.interrupt';
    }
  | {
      type: 'cards.upsert';
      cards: UiCard[];
    }
  | {
      type: 'proposal.pending';
      proposal: PendingProposal;
    }
  | {
      type: 'proposal.resolved';
      proposalId: string;
      status: ProposalStatus;
      message: string;
    }
  | {
      type: 'connector.snapshot';
      connectors: ConnectorStatus[];
    }
  | {
      type: 'error';
      message: string;
      recoverable: boolean;
    };
