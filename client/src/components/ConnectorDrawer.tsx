import { Link2, Unlink, X } from 'lucide-react';
import type { ConnectorId, ConnectorStatus, GoogleAuthStatus } from '@atom/shared';

interface Props {
  connectors: ConnectorStatus[];
  googleAuth: GoogleAuthStatus;
  preferredHonorific: string;
  onUpdateHonorific: (honorific: string) => void;
  onToggle: (id: ConnectorId, enabled: boolean) => void;
  onDisconnectGoogle: () => void;
  onClose: () => void;
}

export function ConnectorDrawer({
  connectors,
  googleAuth,
  preferredHonorific,
  onUpdateHonorific,
  onToggle,
  onDisconnectGoogle,
  onClose
}: Props) {
  return (
    <aside className="drawer-panel">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <strong style={{ fontSize: 15 }}>Pluggable Connectors</strong>
        <button type="button" className="hud-btn" onClick={onClose}>
          <X size={14} />
        </button>
      </div>

      <div
        className="item-row"
        style={{
          cursor: 'default',
          flexDirection: 'column',
          gap: 8,
          borderColor: googleAuth.connected
            ? 'rgba(52, 211, 153, 0.45)'
            : 'rgba(34, 211, 238, 0.35)'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%'
          }}
        >
          <strong style={{ fontSize: 13 }}>Google Account (Calendar & Gmail)</strong>
          <span className={`badge ${googleAuth.connected ? 'emerald' : 'amber'}`}>
            {googleAuth.connected ? 'CONNECTED' : googleAuth.configured ? 'READY' : 'NEEDS .ENV'}
          </span>
        </div>

        {googleAuth.connected ? (
          <>
            <div style={{ fontSize: 12, color: 'var(--success)' }}>
              Linked as {googleAuth.accountEmail || 'Google User'}
            </div>
            <button
              type="button"
              className="hud-btn danger"
              onClick={onDisconnectGoogle}
            >
              <Unlink size={13} /> Disconnect Google
            </button>
          </>
        ) : googleAuth.configured ? (
          <>
            <div style={{ fontSize: 12, color: 'var(--on-surface-variant)' }}>
              OAuth credentials detected. Authorize Atom to read/propose events and emails.
            </div>
            <button
              type="button"
              className="hud-btn primary"
              onClick={() => {
                window.location.assign('/api/oauth/google/start');
              }}
            >
              <Link2 size={13} /> Connect Google Account
            </button>
          </>
        ) : (
          <div style={{ fontSize: 11, color: 'var(--on-surface-variant)', lineHeight: 1.45 }}>
            Copy <code>.env.example</code> to <code>.env</code> in the project root and set{' '}
            <code>GOOGLE_CLIENT_ID</code> &amp; <code>GOOGLE_CLIENT_SECRET</code>, then restart the
            server to enable live Google sign-in.
          </div>
        )}
      </div>

      <div
        className="item-row"
        style={{ cursor: 'default', flexDirection: 'column', gap: 8 }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%'
          }}
        >
          <strong style={{ fontSize: 13 }}>Butler Address (Honorific)</strong>
          <span className="badge cyan">{preferredHonorific || 'NEUTRAL'}</span>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {[
            { label: 'Sir', value: 'Sir' },
            { label: "Ma'am", value: "Ma'am" },
            { label: 'Neutral', value: '' }
          ].map((opt) => (
            <button
              key={opt.label}
              type="button"
              className={`filter-chip ${preferredHonorific === opt.value ? 'active' : ''}`}
              onClick={() => onUpdateHonorific(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ fontSize: 12, color: 'var(--on-surface-variant)' }}>
        Disabled connectors omit their tools from Gemini's active schema and hide their cards
        cleanly without affecting core state.
      </div>

      {connectors.map((c) => {
        const locked = c.id === 'system' || c.id === 'checklist' || c.id === 'logs';
        return (
          <div
            key={c.id}
            className="item-row"
            style={{ cursor: 'default', flexDirection: 'column', gap: 6 }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                width: '100%'
              }}
            >
              <div>
                <strong style={{ fontSize: 13 }}>{c.name}</strong>
                {c.optional && (
                  <span className="badge" style={{ marginLeft: 6 }}>
                    Optional
                  </span>
                )}
              </div>
              <button
                type="button"
                disabled={locked}
                className={`hud-btn ${c.enabled ? 'emerald' : ''}`}
                style={{ opacity: locked ? 0.6 : 1, padding: '4px 10px' }}
                onClick={() => onToggle(c.id, !c.enabled)}
              >
                {locked ? 'CORE' : c.enabled ? 'Enabled' : 'Disabled'}
              </button>
            </div>
            <div style={{ fontSize: 12, color: 'var(--on-surface-variant)' }}>{c.description}</div>
          </div>
        );
      })}
    </aside>
  );
}
