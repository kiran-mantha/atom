import { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2
} from 'lucide-react';
import type { LogEntryItem } from '@atom/shared';

interface Props {
  cardId: string;
  entries: LogEntryItem[];
  availableDates: string[];
  selectedIds: string[];
  onSelectItem: (cardId: string, itemId: string, multi: boolean) => void;
}

function localIsoOffset(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatIsoYmd(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function LogsCardView({
  cardId,
  entries,
  availableDates,
  selectedIds,
  onSelectItem
}: Props) {
  const todayIso = localIsoOffset(0);
  const yesterdayIso = localIsoOffset(-1);
  const latestDate = availableDates[0] ?? todayIso;

  const [selectedDate, setSelectedDate] = useState<string>(latestDate);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calMonth, setCalMonth] = useState<{ year: number; month: number }>(() => {
    const [y, m] = latestDate.split('-').map(Number);
    return { year: y || new Date().getFullYear(), month: (m || 1) - 1 };
  });
  const [draft, setDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedDate && latestDate) {
      setSelectedDate(latestDate);
    }
  }, [latestDate, selectedDate]);

  const activeDate = selectedDate || latestDate;
  const visibleEntries = entries.filter((e) => e.entryDate === activeDate);

  const countByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of entries) {
      map.set(e.entryDate, (map.get(e.entryDate) ?? 0) + 1);
    }
    return map;
  }, [entries]);

  const openCalendarForActive = () => {
    setCalendarOpen((prev) => {
      if (!prev) {
        const [y, m] = activeDate.split('-').map(Number);
        if (y && m) setCalMonth({ year: y, month: m - 1 });
      }
      return !prev;
    });
  };

  const shiftMonth = (delta: number) => {
    setCalMonth(({ year, month }) => {
      const next = new Date(year, month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(calMonth.year, calMonth.month, 1).getDay();
    const daysInMonth = new Date(calMonth.year, calMonth.month + 1, 0).getDate();
    const cells: Array<number | null> = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [calMonth]);

  const monthLabel = new Date(calMonth.year, calMonth.month, 1).toLocaleString([], {
    month: 'short',
    year: 'numeric'
  });

  const handleRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    const content = draft.trim();
    if (!content || submitting) return;

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, date: activeDate })
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || `Failed (${res.status})`);
      }
      const data = (await res.json()) as { entry?: LogEntryItem };
      setDraft('');
      if (data.entry?.entryDate) {
        setSelectedDate(data.entry.entryDate);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save log entry');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/logs/${id}`, { method: 'DELETE' });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* Date bar: Today / Yesterday / Dates + Custom Calendar Toggle */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6,
          flexWrap: 'wrap'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`filter-chip ${activeDate === todayIso ? 'active' : ''}`}
            onClick={() => setSelectedDate(todayIso)}
          >
            Today
          </button>
          <button
            type="button"
            className={`filter-chip ${activeDate === yesterdayIso ? 'active' : ''}`}
            onClick={() => setSelectedDate(yesterdayIso)}
          >
            Yesterday
          </button>
        </div>

        <button
          type="button"
          className={`hud-btn tabular-nums ${calendarOpen ? 'primary' : ''}`}
          style={{
            padding: '4px 9px',
            fontSize: 11,
            fontFamily: 'var(--font-mono)'
          }}
          title="Open calendar (dates with logs are highlighted)"
          onClick={openCalendarForActive}
        >
          <CalendarDays size={13} />
          <span>{activeDate}</span>
        </button>
      </div>

      {/* Custom HUD Calendar Grid with Log Indicators */}
      {calendarOpen && (
        <div
          style={{
            padding: 10,
            borderRadius: 'var(--radius-sm)',
            background: 'var(--surface-lowest)',
            border: '1px solid var(--outline-variant)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <button
              type="button"
              className="hud-btn icon-sm"
              aria-label="Previous month"
              onClick={() => shiftMonth(-1)}
            >
              <ChevronLeft size={14} />
            </button>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 12,
                fontWeight: 600,
                color: 'var(--on-surface)'
              }}
            >
              {monthLabel}
            </span>
            <button
              type="button"
              className="hud-btn icon-sm"
              aria-label="Next month"
              onClick={() => shiftMonth(1)}
            >
              <ChevronRight size={14} />
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, 1fr)',
              gap: 4,
              textAlign: 'center'
            }}
          >
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((wd) => (
              <span
                key={wd}
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 10,
                  color: 'var(--outline)'
                }}
              >
                {wd}
              </span>
            ))}

            {calendarCells.map((day, idx) => {
              if (day === null) return <span key={`empty-${idx}`} />;
              const iso = formatIsoYmd(calMonth.year, calMonth.month, day);
              const count = countByDate.get(iso) ?? 0;
              const isSelected = iso === activeDate;
              const isToday = iso === todayIso;

              return (
                <button
                  key={iso}
                  type="button"
                  title={
                    count > 0
                      ? `${iso}: ${count} log ${count === 1 ? 'entry' : 'entries'}`
                      : iso
                  }
                  onClick={() => {
                    setSelectedDate(iso);
                    setCalendarOpen(false);
                  }}
                  style={{
                    position: 'relative',
                    height: 30,
                    borderRadius: 6,
                    border: isSelected
                      ? '1px solid var(--primary)'
                      : count > 0
                        ? '1px solid rgba(79, 219, 200, 0.45)'
                        : isToday
                          ? '1px solid var(--outline)'
                          : '1px solid transparent',
                    background: isSelected
                      ? 'var(--primary-container)'
                      : count > 0
                        ? 'rgba(79, 219, 200, 0.14)'
                        : 'transparent',
                    color: isSelected
                      ? 'var(--on-primary-container)'
                      : count > 0
                        ? 'var(--on-surface)'
                        : 'var(--on-surface-variant)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 11,
                    fontWeight: count > 0 || isSelected ? 600 : 400,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 0
                  }}
                >
                  <span className="tabular-nums" style={{ lineHeight: 1 }}>
                    {day}
                  </span>
                  {count > 0 && (
                    <span
                      style={{
                        width: 4,
                        height: 4,
                        borderRadius: '50%',
                        marginTop: 2,
                        background: isSelected ? 'var(--on-primary-container)' : 'var(--secondary)'
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 10,
              fontFamily: 'var(--font-mono)',
              color: 'var(--on-surface-variant)'
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: 'var(--secondary)'
              }}
            />
            <span>Teal dot indicates recorded log entries</span>
          </div>
        </div>
      )}

      <form onSubmit={(e) => void handleRecord(e)} style={{ display: 'flex', gap: 6 }}>
        <input
          className="hud-input"
          placeholder={`Log for ${activeDate}...`}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button
          type="submit"
          disabled={submitting || !draft.trim()}
          className="hud-btn primary"
          title="Record log entry"
        >
          <Plus size={14} />
        </button>
      </form>

      {errorMsg && (
        <div style={{ fontSize: 12, color: 'var(--error)' }}>{errorMsg}</div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {visibleEntries.length === 0 && (
          <div style={{ color: 'var(--on-surface-variant)', fontSize: 12, padding: '6px 0' }}>
            No log entries recorded for {activeDate}.
          </div>
        )}
        {visibleEntries.map((entry) => {
          const isSelected = selectedIds.includes(entry.id);
          const time = new Date(entry.createdAt).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit'
          });
          return (
            <div
              key={entry.id}
              className={`item-row ${isSelected ? 'selected' : ''}`}
              style={{ flexDirection: 'column', gap: 6 }}
              onClick={(e) => onSelectItem(cardId, entry.id, e.ctrlKey || e.metaKey)}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  width: '100%',
                  gap: 8
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="badge cyan tabular-nums">{entry.entryDate}</span>
                  <span
                    className="tabular-nums"
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: 11,
                      color: 'var(--on-surface-variant)'
                    }}
                  >
                    {time}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="badge">{entry.source}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleDelete(entry.id);
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--outline)',
                      cursor: 'pointer',
                      padding: 2
                    }}
                    aria-label="Delete log entry"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
              <p
                style={{
                  margin: 0,
                  fontSize: 13,
                  lineHeight: '19px',
                  color: 'var(--on-surface)'
                }}
              >
                {entry.content}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
