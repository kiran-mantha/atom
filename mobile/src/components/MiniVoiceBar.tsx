import type { AtomApp } from '../hooks/useAtomApp';

const STATUS: Record<string, { label: string; dot: string; text: string }> = {
  idle: { label: 'MIC OFF', dot: 'bg-dark-outline', text: 'text-dark-on-surface-variant' },
  connecting: { label: 'CONNECTING', dot: 'bg-warning', text: 'text-warning' },
  listening: { label: 'LISTENING', dot: 'bg-dark-secondary', text: 'text-dark-secondary' },
  thinking: { label: 'THINKING', dot: 'bg-dark-tertiary', text: 'text-dark-tertiary' },
  speaking: { label: 'SPEAKING', dot: 'bg-dark-primary', text: 'text-dark-primary' }
};

interface MiniVoiceBarProps {
  app: AtomApp;
  onExpand: () => void;
  onEnd: () => void;
}

/**
 * Floating voice pill shown while the Live session is minimized. The full
 * voice screen is unmounted (its ribbon canvas stops), but the session keeps
 * running so the user can move around the app and tap back in at any time.
 */
export function MiniVoiceBar({ app, onExpand, onEnd }: MiniVoiceBarProps) {
  const label = app.audio.micMuted
    ? 'MUTED'
    : app.status !== 'idle'
      ? app.status
      : app.audio.micActive
        ? 'connecting'
        : 'idle';
  const state = STATUS[label] ?? STATUS.idle;
  const caption = app.liveModelText || app.liveUserText || app.error;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-gutter-md"
      style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 10px)' }}
    >
      <div className="pointer-events-auto flex w-full max-w-[398px] items-center gap-gutter-xs rounded-full border border-dark-primary/30 bg-[rgba(9,13,22,0.88)] px-1.5 py-1.5 shadow-[0_10px_28px_rgba(0,0,0,0.6)] backdrop-blur-md">
        <button
          type="button"
          onClick={onExpand}
          aria-label="Open voice mode"
          className="flex min-w-0 flex-1 items-center gap-gutter-sm rounded-full pl-1 pr-gutter-sm text-left"
        >
          <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-dark-primary-container/25 text-dark-primary">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              graphic_eq
            </span>
            {(app.status === 'listening' || app.status === 'speaking') && (
              <span
                className={`absolute inset-0 animate-ping rounded-full border ${
                  app.status === 'speaking' ? 'border-dark-primary/40' : 'border-dark-secondary/40'
                }`}
              />
            )}
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="flex items-center gap-1.5">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${state.dot}`} />
              <span
                className={`font-mono text-[10px] uppercase tracking-[0.18em] ${state.text}`}
              >
                {state.label}
              </span>
              {app.audio.micMuted && (
                <span className="material-symbols-outlined text-[12px] text-dark-error" aria-hidden="true">
                  mic_off
                </span>
              )}
            </span>
            <span className="truncate font-body text-[11px] leading-tight text-dark-on-surface-variant">
              {caption || 'Voice session running · tap to open'}
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={onEnd}
          aria-label="End voice session"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-dark-error/40 bg-dark-error-container/50 text-dark-error"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            call_end
          </span>
        </button>
      </div>
    </div>
  );
}
