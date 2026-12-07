import type { EmailSummaryItem } from '@atom/shared';

interface Props {
  cardId: string;
  emails: EmailSummaryItem[];
  selectedIds: string[];
  onSelectItem: (cardId: string, itemId: string, multi: boolean) => void;
}

function formatSenderName(raw: string): string {
  const match = raw.match(/^([^<]+)<[^>]+>$/);
  if (match) return match[1].replace(/["']/g, '').trim();
  return raw;
}

function formatEmailTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  return sameDay
    ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function EmailListCardView({ cardId, emails, selectedIds, onSelectItem }: Props) {
  const latestSeven = emails.slice(0, 7);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontFamily: 'var(--font-mono)',
          fontSize: 11,
          color: 'var(--on-surface-variant)'
        }}
      >
        <span>LATEST {latestSeven.length} MESSAGES</span>
        <span className="tabular-nums">MAX 7</span>
      </div>

      {latestSeven.length === 0 && (
        <div style={{ color: 'var(--on-surface-variant)', fontSize: 12 }}>
          No recent emails found.
        </div>
      )}

      {latestSeven.map((mail) => {
        const isSelected = selectedIds.includes(mail.threadId);
        return (
          <div
            key={mail.threadId}
            className={`item-row ${isSelected ? 'selected' : ''}`}
            style={{ flexDirection: 'column', gap: 4 }}
            onClick={(e) => onSelectItem(cardId, mail.threadId, e.ctrlKey || e.metaKey)}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                width: '100%',
                gap: 8
              }}
            >
              <span
                title={mail.sender}
                style={{
                  fontSize: 11,
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--secondary)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}
              >
                {formatSenderName(mail.sender)}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                {mail.hasAppointmentHint && (
                  <span className="badge amber">{mail.extractedTime || 'Appt'}</span>
                )}
                <span
                  className="tabular-nums"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 11,
                    color: 'var(--on-surface-variant)'
                  }}
                >
                  {formatEmailTimestamp(mail.timestamp)}
                </span>
              </div>
            </div>

            <strong
              style={{
                fontSize: 13,
                color: 'var(--on-surface)',
                lineHeight: '18px'
              }}
            >
              {mail.subject}
            </strong>

            <div
              style={{
                fontSize: 12,
                lineHeight: '17px',
                color: 'var(--on-surface-variant)',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden'
              }}
            >
              {mail.snippet}
            </div>
          </div>
        );
      })}
    </div>
  );
}
