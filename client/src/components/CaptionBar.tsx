import { LogOut, MessageSquare, Network } from 'lucide-react';
import type { AtomState, GeminiLinkStatus } from '@atom/shared';

interface Props {
  atomState: AtomState;
  modelName: string;
  wsConnected: boolean;
  geminiStatus: GeminiLinkStatus;
  geminiDetail: string;
  chatOpen: boolean;
  onRecheckGemini: () => void;
  onToggleChat: () => void;
  onOpenConnectors: () => void;
  userEmail?: string;
  onSignOut?: () => void;
}

export function CaptionBar({
  atomState,
  modelName,
  wsConnected,
  geminiStatus,
  geminiDetail,
  chatOpen,
  onRecheckGemini,
  onToggleChat,
  onOpenConnectors,
  userEmail,
  onSignOut
}: Props) {
  const linkMeta = !wsConnected
    ? { label: 'RECONNECTING', color: 'var(--tertiary)', title: 'WebSocket disconnected' }
    : geminiStatus === 'unconfigured'
      ? { label: 'NO GEMINI KEY', color: 'var(--tertiary)', title: geminiDetail }
      : geminiStatus === 'error'
        ? { label: 'GEMINI ERROR', color: 'var(--error)', title: geminiDetail }
        : { label: 'GEMINI LINKED', color: 'var(--success)', title: geminiDetail };

  return (
    <header className="hud-header">
      <div className="brand">
        <div className={`brand-icon-box ${atomState}`}>
          <img src="/atom.svg" alt="" className="brand-icon" width={28} height={28} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="brand-title">ATOM</span>
            <span className={`status-pill ${atomState}`}>
              {atomState.replace('_', ' ')}
            </span>
          </div>
          <span className="brand-sub">{modelName} · neural-hud-v4</span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <button
          type="button"
          className="linked-pill"
          style={{ cursor: 'pointer', color: 'var(--on-surface)' }}
          title={`${linkMeta.title} (click to re-verify)`}
          onClick={onRecheckGemini}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: linkMeta.color
            }}
          />
          <span>Gemini</span>
        </button>

        <button type="button" className="hud-btn" onClick={onOpenConnectors}>
          <Network size={14} color="var(--on-surface-variant)" /> Connectors
        </button>

        <button
          type="button"
          className="hud-btn primary"
          aria-expanded={chatOpen}
          onClick={onToggleChat}
        >
          <MessageSquare size={14} />
          <span>{chatOpen ? 'Atom Chat' : 'Open Chat'}</span>
        </button>

        {onSignOut && (
          <div className="account-control">
            {userEmail && (
              <span className="account-email" title={userEmail}>
                {userEmail}
              </span>
            )}
            <button
              type="button"
              className="hud-btn account-signout"
              title="Sign out"
              onClick={onSignOut}
            >
              <LogOut size={14} aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
