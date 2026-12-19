import type { AtomApp } from '../hooks/useAtomApp';
import { getTheme } from '../lib/themes';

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
  const theme = getTheme(app.store.data.settings.themeId);
  const isUtility = theme.id === 'utility';
  const isBotanical = theme.id === 'botanical';
  const isCyberpunk = theme.id === 'cyberpunk';
  const isSwiss = theme.id === 'swiss';
  const isBoxy =
    isUtility ||
    theme.navStyle === 'docked-grid' ||
    theme.navStyle === 'floating-box';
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
      className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-2.5"
      style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 10px)' }}
    >
      <div
        className={`pointer-events-auto flex w-full max-w-[410px] items-center gap-gutter-xs ${
          isSwiss
            ? 'rounded-none border-2 border-[#0A0A0A] bg-white p-1.5 shadow-none'
            : `atom-nav-dock px-1.5 py-1.5 ${
                isBotanical
                  ? 'rounded-full bg-[#1E2D24] p-2'
                  : isUtility
                    ? 'rounded-sm border-[#333A31] bg-[#1E221D]'
                    : isCyberpunk
                      ? 'rounded-none border border-[#FF1E56]/35 border-t-2 border-t-[#FF1E56] bg-[#160B14]'
                      : isBoxy
                        ? 'rounded-sm'
                        : 'rounded-full'
              }`
        }`}
      >
        <button
          type="button"
          onClick={onExpand}
          aria-label="Open voice mode"
          className={`flex min-w-0 flex-1 items-center gap-gutter-sm text-left ${
            isSwiss ? 'pl-1 pr-1' : 'rounded-full pl-1 pr-gutter-sm'
          }`}
        >
          <span
            className={`relative flex h-8 w-8 shrink-0 items-center justify-center ${
              isCyberpunk || isSwiss ? 'rounded-none' : 'rounded-full'
            } ${
              isSwiss
                ? 'bg-[#DC2626] text-white'
                : isBotanical
                  ? 'bg-[#6B8F71] text-white'
                  : isCyberpunk
                    ? 'border border-[#FF1E56]/50 bg-[#FF1E56]/15 text-[#FF1E56]'
                    : 'bg-dark-primary-container/25 text-dark-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              graphic_eq
            </span>
            {(app.status === 'listening' || app.status === 'speaking') && (
              <span
                className={`absolute inset-0 animate-ping border ${
                  isCyberpunk || isSwiss ? 'rounded-none' : 'rounded-full'
                } ${
                  isSwiss
                    ? app.status === 'speaking'
                      ? 'border-[#DC2626]/60'
                      : 'border-[#0A0A0A]/35'
                    : isBotanical
                      ? app.status === 'speaking'
                        ? 'border-[#C97A5B]/60'
                        : 'border-[#A7BDB0]/60'
                      : app.status === 'speaking'
                        ? 'border-dark-primary/40'
                        : 'border-dark-secondary/40'
                }`}
              />
            )}
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="flex items-center gap-1.5">
              <span
                className={`h-1.5 w-1.5 shrink-0 ${
                  isSwiss
                    ? `rounded-none ${label === 'idle' || label === 'connecting' ? 'bg-[#525252]' : 'bg-[#DC2626]'}`
                    : `rounded-full ${isBotanical ? 'bg-[#A7BDB0]' : state.dot}`
                }`}
              />
              <span
                className={`font-mono text-[10px] uppercase ${
                  isSwiss
                    ? 'font-bold tracking-[0.14em] text-[#0A0A0A]'
                    : `tracking-[0.18em] ${isBotanical ? 'text-[#A7BDB0]' : state.text}`
                }`}
              >
                {state.label}
              </span>
              {app.audio.micMuted && (
                <span
                  className={`material-symbols-outlined text-[12px] ${
                    isSwiss
                      ? 'text-[#DC2626]'
                      : isBotanical
                        ? 'text-[#C97A5B]'
                        : 'text-dark-error'
                  }`}
                  aria-hidden="true"
                >
                  mic_off
                </span>
              )}
            </span>
            <span
              className={`truncate font-body text-[11px] leading-tight ${
                isSwiss
                  ? 'text-[#525252]'
                  : isBotanical
                    ? 'text-[#B8C9BC]'
                    : 'text-dark-on-surface-variant'
              }`}
            >
              {caption || 'Voice session running · tap to open'}
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={onEnd}
          aria-label="End voice session"
          className={`flex h-8 w-8 shrink-0 items-center justify-center transition-colors ${
            isSwiss
              ? 'rounded-none bg-[#DC2626] text-white hover:bg-[#B91C1C]'
              : isBotanical
                ? 'rounded-full bg-[#C97A5B] text-white hover:bg-[#B86A4C]'
                : isUtility
                  ? 'rounded-sm bg-[#7F1D1D] text-white'
                  : isBoxy
                    ? 'rounded-sm border border-dark-error/40 bg-dark-error-container/50 text-dark-error'
                    : 'rounded-full border border-dark-error/40 bg-dark-error-container/50 text-dark-error'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            call_end
          </span>
        </button>
      </div>
    </div>
  );
}
