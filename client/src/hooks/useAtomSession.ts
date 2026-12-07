import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AtomState,
  CardLayout,
  ClientToServerMessage,
  ConnectorId,
  ConnectorStatus,
  GeminiLinkStatus,
  GoogleAuthStatus,
  PendingProposal,
  ServerToClientMessage,
  TranscriptChunk,
  UiCard,
  UiContext
} from '@atom/shared';
import { useAudioPipeline } from './useAudioPipeline';

const DEFAULT_LAYOUTS: Record<string, Partial<CardLayout>> = {
  'card-system-capabilities': { zone: 'left_rail', x: 0, y: 0, width: 300, height: 510 },
  'card-calendar-agenda': { zone: 'left_rail', x: 0, y: 0, width: 300, height: 480 },
  'card-checklist-main': { zone: 'canvas', x: 20, y: 20, width: 440, height: 630 },
  'card-system-ideas': { zone: 'canvas', x: 20, y: 670, width: 440, height: 480 },
  'card-logs-daily': { zone: 'canvas', x: 484, y: 20, width: 420, height: 570 },
  'card-gmail-inbox': { zone: 'canvas', x: 484, y: 610, width: 420, height: 540 },
  'card-job-pipeline': { zone: 'canvas', x: 924, y: 20, width: 380, height: 540 }
};

export function useAtomSession(enabled: boolean, onUnauthorized?: () => void) {
  const [cards, setCards] = useState<Record<string, UiCard>>({});
  const [layouts, setLayouts] = useState<Record<string, CardLayout>>({});
  const [connectors, setConnectors] = useState<ConnectorStatus[]>([]);
  const [googleAuth, setGoogleAuth] = useState<GoogleAuthStatus>({
    configured: false,
    connected: false,
    redirectUri: 'http://localhost:8787/api/oauth/google/callback'
  });
  const [pendingProposals, setPendingProposals] = useState<PendingProposal[]>([]);
  const [transcripts, setTranscripts] = useState<TranscriptChunk[]>([]);
  const [atomState, setAtomState] = useState<AtomState>('idle');
  const [mode, setMode] = useState<'live' | 'text'>('text');
  const [modelName, setModelName] = useState<string>('gemini-2.5-flash');
  const [liveConnected, setLiveConnected] = useState(false);
  const [wsConnected, setWsConnected] = useState(false);
  const [geminiStatus, setGeminiStatus] = useState<GeminiLinkStatus>('connected');
  const [geminiDetail, setGeminiDetail] = useState<string>('Checking Gemini API...');
  const [preferredHonorific, setPreferredHonorific] = useState<string>('Sir');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const [focusedCardId, setFocusedCardId] = useState<string | undefined>(undefined);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const layoutSaveTimerRef = useRef<number | null>(null);

  const onUnauthorizedRef = useRef(onUnauthorized);
  onUnauthorizedRef.current = onUnauthorized;

  const authFetch = useCallback(async (input: string, init?: RequestInit) => {
    const res = await fetch(input, { ...init, credentials: 'same-origin' });
    if (res.status === 401) {
      onUnauthorizedRef.current?.();
      return null;
    }
    return res;
  }, []);

  const sendWs = useCallback((msg: ClientToServerMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
  }, []);

  const onAudioChunk = useCallback(
    (pcmBase64: string, sampleRate: number) => {
      sendWs({ type: 'audio.chunk', pcmBase64, sampleRate });
    },
    [sendWs]
  );

  const audio = useAudioPipeline(onAudioChunk);

  const ensureLayoutsForCards = useCallback((incoming: UiCard[]) => {
    setLayouts((prev) => {
      const next = { ...prev };
      let changed = false;
      incoming.forEach((card, idx) => {
        if (!next[card.cardId]) {
          const preset = DEFAULT_LAYOUTS[card.cardId];
          next[card.cardId] = {
            cardId: card.cardId,
            cardType: card.type,
            connectorId: card.connectorId,
            zone: preset?.zone ?? 'canvas',
            x: preset?.x ?? 24 + idx * 36,
            y: preset?.y ?? 24 + idx * 36,
            width: preset?.width ?? 380,
            height: preset?.height ?? 510,
            isCollapsed: false,
            zIndex: idx + 1
          };
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, []);

  const uiContext: UiContext = useMemo(() => {
    const visibleCardSummaries = Object.values(cards).map((c) => {
      switch (c.type) {
        case 'ChecklistCard':
          return {
            cardId: c.cardId,
            type: c.type,
            title: c.title,
            itemCount: c.items.length,
            preview: c.items.slice(0, 4).map((i) => `${i.completed ? '[x]' : '[ ]'} ${i.title}`)
          };
        case 'CalendarCard':
          return {
            cardId: c.cardId,
            type: c.type,
            title: c.title,
            itemCount: c.events.length,
            preview: c.events.slice(0, 3).map((e) => `${e.title} (${e.startIso})`)
          };
        case 'EmailListCard':
          return {
            cardId: c.cardId,
            type: c.type,
            title: c.title,
            itemCount: c.emails.length,
            preview: c.emails.slice(0, 4).map((m) => `${m.subject} — ${m.sender}`)
          };
        case 'LogsCard':
          return {
            cardId: c.cardId,
            type: c.type,
            title: c.title,
            itemCount: c.entries.length,
            preview: c.entries.slice(0, 3).map((l) => `[${l.entryDate}] ${l.content}`)
          };
        case 'JobPipelineCard':
          return {
            cardId: c.cardId,
            type: c.type,
            title: c.title,
            itemCount: c.applications.length,
            preview: c.applications.slice(0, 3).map((a) => `${a.company} (${a.stage})`)
          };
        case 'ImprovementIdeasCard':
          return {
            cardId: c.cardId,
            type: c.type,
            title: c.title,
            itemCount: c.ideas.length,
            preview: c.ideas.slice(0, 3).map((i) => `${i.title} [${i.status}]`)
          };
        case 'SystemCapabilitiesCard':
          return {
            cardId: c.cardId,
            type: c.type,
            title: c.title,
            itemCount: c.connectors.length,
            preview: c.connectors.filter((cn) => cn.enabled).map((cn) => cn.id)
          };
      }
    });
    return { focusedCardId, selectedItemIds, visibleCardSummaries };
  }, [cards, focusedCardId, selectedItemIds]);

  // Initial REST bootstrap
  useEffect(() => {
    if (!enabled) return;
    void (async () => {
      try {
        const res = await authFetch('/api/bootstrap');
        if (!res || !res.ok) return;
        const data = (await res.json()) as {
          cards: UiCard[];
          layouts: CardLayout[];
          connectors: ConnectorStatus[];
          pendingProposals: PendingProposal[];
          googleAuth?: GoogleAuthStatus;
          preferredHonorific?: string;
        };
        const cardMap: Record<string, UiCard> = {};
        for (const c of data.cards) cardMap[c.cardId] = c;
        setCards(cardMap);

        const layoutMap: Record<string, CardLayout> = {};
        for (const l of data.layouts) layoutMap[l.cardId] = l;
        setLayouts(layoutMap);
        ensureLayoutsForCards(data.cards);

        setConnectors(data.connectors);
        setPendingProposals(data.pendingProposals);
        if (data.googleAuth) setGoogleAuth(data.googleAuth);
        if (typeof data.preferredHonorific === 'string') {
          setPreferredHonorific(data.preferredHonorific);
        }

        const params = new URLSearchParams(window.location.search);
        if (params.get('google_error')) {
          setErrorBanner(`Google OAuth error: ${params.get('google_error')}`);
          window.history.replaceState({}, '', '/');
        } else if (params.get('google') === 'connected') {
          window.history.replaceState({}, '', '/');
        }
      } catch {
        // WS will populate when ready
      }
    })();
  }, [authFetch, enabled, ensureLayoutsForCards]);

  // WebSocket lifecycle
  useEffect(() => {
    if (!enabled) {
      setWsConnected(false);
      return;
    }
    let closed = false;
    let reconnectTimer: number | null = null;

    const connect = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        setWsConnected(true);
        setErrorBanner(null);
      };

      ws.onmessage = (ev) => {
        const msg = JSON.parse(String(ev.data)) as ServerToClientMessage;
        switch (msg.type) {
          case 'session.state':
            setAtomState(msg.state);
            setMode(msg.mode);
            setModelName(msg.model);
            setLiveConnected(msg.liveConnected);
            setGeminiStatus(msg.geminiStatus);
            if (msg.geminiDetail) setGeminiDetail(msg.geminiDetail);
            if (msg.mode === 'text') {
              audio.stopMic();
            }
            break;
          case 'connector.snapshot':
            setConnectors(msg.connectors);
            break;
          case 'cards.upsert': {
            setCards((prev) => {
              const next = { ...prev };
              for (const c of msg.cards) next[c.cardId] = c;
              return next;
            });
            ensureLayoutsForCards(msg.cards);
            break;
          }
          case 'transcript.chunk': {
            if (msg.chunk.role === 'user') {
              audio.setInterimSpeech('');
            }
            setTranscripts((prev) => {
              const idx = prev.findIndex((t) => t.id === msg.chunk.id);
              if (idx >= 0) {
                const copy = [...prev];
                copy[idx] = msg.chunk;
                return copy;
              }
              return [...prev.slice(-30), msg.chunk];
            });
            break;
          }
          case 'audio.delta':
            audio.playPcmChunk(msg.pcmBase64, msg.sampleRate);
            break;
          case 'audio.interrupt':
            audio.interruptPlayback();
            break;
          case 'proposal.pending':
            setPendingProposals((prev) => [
              msg.proposal,
              ...prev.filter((p) => p.proposalId !== msg.proposal.proposalId)
            ]);
            break;
          case 'proposal.resolved':
            setPendingProposals((prev) =>
              prev.filter((p) => p.proposalId !== msg.proposalId)
            );
            break;
          case 'error':
            setErrorBanner(msg.message);
            break;
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        setLiveConnected(false);
        audio.stopMic();
        if (!closed) {
          reconnectTimer = window.setTimeout(connect, 1800);
        }
      };
    };

    connect();
    return () => {
      closed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [audio.interruptPlayback, audio.playPcmChunk, audio.stopMic, enabled, ensureLayoutsForCards]);

  // Sync UI context to backend whenever focus or selection changes
  useEffect(() => {
    if (!enabled) return;
    sendWs({ type: 'ui.context', uiContext });
  }, [enabled, sendWs, uiContext]);

  const persistLayouts = useCallback((nextLayouts: Record<string, CardLayout>) => {
    if (layoutSaveTimerRef.current) clearTimeout(layoutSaveTimerRef.current);
    layoutSaveTimerRef.current = window.setTimeout(() => {
      void authFetch('/api/layouts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ layouts: Object.values(nextLayouts) })
      });
    }, 350);
  }, [authFetch]);

  const updateLayout = useCallback(
    (cardId: string, patch: Partial<CardLayout>) => {
      setLayouts((prev) => {
        const current = prev[cardId];
        if (!current) return prev;
        const maxZ = Object.values(prev).reduce((m, l) => Math.max(m, l.zIndex), 1);
        const next = {
          ...prev,
          [cardId]: {
            ...current,
            ...patch,
            zIndex: patch.zIndex ?? maxZ + 1
          }
        };
        persistLayouts(next);
        return next;
      });
    },
    [persistLayouts]
  );

  const toggleSelectItem = useCallback((cardId: string, itemId: string, multi: boolean) => {
    setFocusedCardId(cardId);
    setSelectedItemIds((prev) => {
      if (!multi) {
        return prev.length === 1 && prev[0] === itemId ? [] : [itemId];
      }
      return prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId];
    });
  }, []);

  const startLiveVoice = useCallback(async () => {
    const ok = await audio.startMic();
    if (ok) {
      sendWs({ type: 'session.start', mode: 'live', uiContext });
    }
  }, [audio, sendWs, uiContext]);

  const stopLiveVoice = useCallback(() => {
    audio.stopMic();
    audio.interruptPlayback();
    sendWs({ type: 'session.start', mode: 'text', uiContext });
  }, [audio, sendWs, uiContext]);

  const triggerBargeIn = useCallback(() => {
    audio.interruptPlayback();
    sendWs({ type: 'barge_in' });
  }, [audio, sendWs]);

  const sendTextTurn = useCallback(
    (text: string) => {
      setErrorBanner(null);
      sendWs({ type: 'text.turn', text, uiContext });
    },
    [sendWs, uiContext]
  );

  const decideProposal = useCallback(
    (proposalId: string, decision: 'APPROVE' | 'REJECT') => {
      sendWs({ type: 'proposal.decide', proposalId, decision });
    },
    [sendWs]
  );

  const toggleConnector = useCallback(async (connectorId: ConnectorId, connectorEnabled: boolean) => {
    const res = await authFetch(`/api/connectors/${connectorId}/toggle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: connectorEnabled })
    });
    if (res?.ok) {
      const data = (await res.json()) as {
        connectors: ConnectorStatus[];
        cards: UiCard[];
      };
      setConnectors(data.connectors);
      const nextCards: Record<string, UiCard> = {};
      for (const c of data.cards) nextCards[c.cardId] = c;
      setCards(nextCards);
    }
  }, [authFetch]);

  const disconnectGoogle = useCallback(async () => {
    const res = await authFetch('/api/oauth/google/disconnect', { method: 'POST' });
    if (res?.ok) {
      const data = (await res.json()) as {
        googleAuth: GoogleAuthStatus;
        connectors: ConnectorStatus[];
        cards: UiCard[];
      };
      setGoogleAuth(data.googleAuth);
      setConnectors(data.connectors);
      const nextCards: Record<string, UiCard> = {};
      for (const c of data.cards) nextCards[c.cardId] = c;
      setCards(nextCards);
    }
  }, [authFetch]);

  const recheckGemini = useCallback(async () => {
    setGeminiDetail('Probing Gemini API...');
    try {
      const res = await authFetch('/api/health?probe=gemini');
      if (res?.ok) {
        const data = (await res.json()) as {
          geminiHealth?: { status: GeminiLinkStatus; detail: string };
        };
        if (data.geminiHealth) {
          setGeminiStatus(data.geminiHealth.status);
          setGeminiDetail(data.geminiHealth.detail);
        }
      }
    } catch {
      setGeminiStatus('error');
      setGeminiDetail('Could not reach local Atom server');
    }
  }, [authFetch]);

  const updateHonorific = useCallback(async (honorific: string) => {
    const res = await authFetch('/api/settings/persona', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ preferredHonorific: honorific })
    });
    if (res?.ok) {
      const data = (await res.json()) as { preferredHonorific: string };
      setPreferredHonorific(data.preferredHonorific);
    }
  }, [authFetch]);

  return {
    cards,
    layouts,
    connectors,
    googleAuth,
    preferredHonorific,
    updateHonorific,
    pendingProposals,
    transcripts,
    atomState,
    mode,
    modelName,
    liveConnected,
    wsConnected,
    geminiStatus,
    geminiDetail,
    recheckGemini,
    errorBanner,
    setErrorBanner,
    focusedCardId,
    setFocusedCardId,
    selectedItemIds,
    toggleSelectItem,
    updateLayout,
    audio,
    startLiveVoice,
    stopLiveVoice,
    triggerBargeIn,
    sendTextTurn,
    decideProposal,
    toggleConnector,
    disconnectGoogle
  };
}
