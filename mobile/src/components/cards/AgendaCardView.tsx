import { useState } from 'react';
import type { AgendaEvent } from '../../lib/types';
import { CardShell } from './CardShell';

function formatDay(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

function defaultStart(): string {
  const date = new Date(Date.now() + 60 * 60_000);
  date.setMinutes(date.getMinutes() < 30 ? 30 : 0);
  date.setSeconds(0, 0);
  if (date.getMinutes() === 0) date.setHours(date.getHours() + 1);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

interface AgendaCardViewProps {
  events: AgendaEvent[];
  onAdd: (title: string, startIso: string, durationMinutes: number) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export function AgendaCardView({ events, onAdd, onDelete, onClose }: AgendaCardViewProps) {
  const [title, setTitle] = useState('');
  const [start, setStart] = useState(defaultStart);
  const [duration, setDuration] = useState(60);
  const [open, setOpen] = useState(false);

  const now = Date.now();
  const upcoming = events.filter((event) => new Date(event.startIso).getTime() >= now);
  const sorted = [
    ...upcoming.sort((a, b) => new Date(a.startIso).getTime() - new Date(b.startIso).getTime()),
    ...events
      .filter((event) => new Date(event.startIso).getTime() < now)
      .sort((a, b) => new Date(b.startIso).getTime() - new Date(a.startIso).getTime())
  ];

  const submit = () => {
    const value = title.trim();
    const parsed = new Date(start);
    if (!value || Number.isNaN(parsed.getTime())) return;
    onAdd(value, parsed.toISOString(), duration);
    setTitle('');
    setStart(defaultStart());
    setOpen(false);
  };

  return (
    <CardShell
      icon="calendar_today"
      tone="secondary"
      title="Agenda & Events"
      subtitle={`${upcoming.length} Upcoming · Stored On Device`}
      onClose={onClose}
    >
      {open ? (
        <form
          className="smoked-glass-subcard flex flex-col gap-gutter-sm rounded-sm p-gutter-md"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-label-sm uppercase text-dark-on-surface-variant">Title</span>
            <input
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Enter a title"
              maxLength={120}
              className="recessed-glass-input rounded-sm px-gutter-md py-gutter-sm text-body-sm text-dark-on-surface focus:border-dark-primary focus:outline-none"
            />
          </label>
          <div className="flex gap-gutter-sm">
            <label className="flex flex-1 flex-col gap-gutter-xs">
              <span className="font-mono text-label-sm uppercase text-dark-on-surface-variant">Start</span>
              <input
                type="datetime-local"
                value={start}
                onChange={(event) => setStart(event.target.value)}
                className="recessed-glass-input rounded-sm px-gutter-sm py-gutter-sm font-body text-body-sm text-dark-on-surface focus:border-dark-primary focus:outline-none"
              />
            </label>
            <label className="flex w-[92px] flex-col gap-gutter-xs">
              <span className="font-mono text-label-sm uppercase text-dark-on-surface-variant">Min</span>
              <input
                type="number"
                min={5}
                max={1440}
                step={5}
                value={duration}
                onChange={(event) => setDuration(Number(event.target.value))}
                className="recessed-glass-input rounded-sm px-gutter-sm py-gutter-sm font-body text-body-sm text-dark-on-surface focus:border-dark-primary focus:outline-none"
              />
            </label>
          </div>
          <div className="flex gap-gutter-sm">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex-1 rounded-sm border border-dark-outline-variant py-2 font-label text-label-lg text-dark-on-surface-variant"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!title.trim()}
              className="flex-1 rounded-sm bg-dark-secondary/25 py-2 font-label text-label-lg font-semibold text-dark-secondary disabled:opacity-40"
            >
              Add Event
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center justify-center gap-gutter-sm rounded-sm border border-dashed border-dark-outline-variant py-2.5 font-label text-label-lg text-dark-on-surface-variant transition-colors hover:border-dark-secondary hover:text-dark-secondary"
        >
          <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
            add
          </span>
          Schedule a block
        </button>
      )}

      <div className="no-scrollbar flex flex-1 min-h-0 flex-col gap-gutter-sm overflow-y-auto">
        {sorted.length === 0 && (
          <p className="py-gutter-lg text-center font-body text-body-sm text-dark-on-surface-variant">
            Nothing scheduled. Add a block above, or say “put gym at 7pm tomorrow” in Voice or Chat.
          </p>
        )}
        {sorted.map((event) => {
          const isPast = new Date(event.startIso).getTime() < now;
          return (
            <div
              key={event.id}
              className={`smoked-glass-subcard flex items-start gap-gutter-sm rounded-sm p-gutter-md ${
                isPast ? 'opacity-55' : ''
              }`}
            >
              <div className="flex w-14 shrink-0 flex-col items-center">
                <span className="font-mono text-mono-xs uppercase text-dark-on-surface-variant">
                  {formatDay(event.startIso).split(',')[0]}
                </span>
                <span className="font-title text-title-sm text-dark-secondary">
                  {formatTime(event.startIso)}
                </span>
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-gutter-xs">
                <span className="font-body text-body-md text-dark-on-surface">{event.title}</span>
                <span className="font-mono text-label-sm uppercase text-dark-on-surface-variant">
                  {formatDay(event.startIso)} · {event.durationMinutes} min
                  {event.location ? ` · ${event.location}` : ''}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onDelete(event.id)}
                aria-label={`Delete ${event.title}`}
                className="mt-0.5 text-dark-on-surface-variant hover:text-dark-error"
              >
                <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                  delete
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </CardShell>
  );
}
