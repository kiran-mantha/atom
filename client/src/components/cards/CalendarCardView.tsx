import { Clock, MapPin } from 'lucide-react';
import type { CalendarEventItem } from '@atom/shared';

interface Props {
  cardId: string;
  events: CalendarEventItem[];
  selectedIds: string[];
  onSelectItem: (cardId: string, itemId: string, multi: boolean) => void;
}

export function CalendarCardView({ cardId, events, selectedIds, onSelectItem }: Props) {
  const formatTime = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {events.length === 0 && (
        <div style={{ color: 'var(--on-surface-variant)', fontSize: 12 }}>No scheduled events.</div>
      )}
      {events.map((evt) => {
        const isSelected = selectedIds.includes(evt.id);
        return (
          <div
            key={evt.id}
            className={`item-row ${isSelected ? 'selected' : ''}`}
            style={{ flexDirection: 'column', gap: 4 }}
            onClick={(e) => onSelectItem(cardId, evt.id, e.ctrlKey || e.metaKey)}
          >
            <strong style={{ fontSize: 13 }}>{evt.title}</strong>
            <div
              className="tabular-nums"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 11,
                color: 'var(--primary)',
                fontFamily: 'var(--font-mono)'
              }}
            >
              <Clock size={12} />
              <span>{formatTime(evt.startIso)}</span>
            </div>
            {evt.location && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: 11,
                  color: 'var(--on-surface-variant)'
                }}
              >
                <MapPin size={12} />
                <span>{evt.location}</span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
