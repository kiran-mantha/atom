import type { ConnectorStatus } from '@atom/shared';

interface Props {
  connectors: ConnectorStatus[];
  recentErrorsCount: number;
  runtimeInfo: {
    model: string;
    voiceActive: boolean;
    dbPath: string;
  };
}

export function SystemCapabilitiesCardView({
  connectors,
  recentErrorsCount,
  runtimeInfo
}: Props) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 6,
          fontSize: 11,
          fontFamily: 'var(--font-mono)'
        }}
      >
        <div className="item-row" style={{ cursor: 'default', flexDirection: 'column', gap: 2 }}>
          <span style={{ color: 'var(--on-surface-variant)' }}>MODEL</span>
          <span style={{ color: 'var(--primary)', wordBreak: 'break-all' }}>
            {runtimeInfo.model}
          </span>
        </div>
        <div className="item-row" style={{ cursor: 'default', flexDirection: 'column', gap: 2 }}>
          <span style={{ color: 'var(--on-surface-variant)' }}>AUDIT ERRORS</span>
          <span
            className="tabular-nums"
            style={{
              color: recentErrorsCount > 0 ? 'var(--tertiary)' : 'var(--success)'
            }}
          >
            {recentErrorsCount} recent
          </span>
        </div>
      </div>

      <div style={{ fontSize: 11, color: 'var(--on-surface-variant)', textTransform: 'uppercase', fontFamily: 'var(--font-mono)' }}>
        Registered Connectors ({connectors.filter((c) => c.enabled).length}/{connectors.length} active)
      </div>

      {connectors.map((c) => (
        <div
          key={c.id}
          className="item-row"
          style={{ cursor: 'default', flexDirection: 'column', gap: 4 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
            <strong style={{ fontSize: 12 }}>{c.name}</strong>
            <span className={`badge ${c.enabled ? 'emerald' : 'amber'}`}>
              {c.enabled ? 'ENABLED' : 'OFF'}
            </span>
          </div>
          <div style={{ fontSize: 11, color: 'var(--on-surface-variant)' }}>{c.description}</div>
          {c.enabled && c.tools.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 2 }}>
              {c.tools.map((t) => (
                <span key={t} className="badge cyan">
                  {t}
                </span>
              ))}
            </div>
          )}
          {!c.enabled && c.reason && (
            <div style={{ fontSize: 11, color: 'var(--tertiary)' }}>{c.reason}</div>
          )}
        </div>
      ))}
    </div>
  );
}
