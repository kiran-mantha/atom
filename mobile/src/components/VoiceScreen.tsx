import { useEffect, useState } from 'react';
import type { AtomApp } from '../hooks/useAtomApp';
import { RibbonCanvas } from './RibbonCanvas';

const VOICE_STATE: Record<string, { label: string; dot: string; text: string; energy: number }> = {
  idle: {
    label: 'STANDBY',
    dot: 'bg-dark-outline',
    text: 'text-dark-on-surface-variant',
    energy: 0.1
  },
  listening: {
    label: 'LISTENING',
    dot: 'bg-dark-secondary',
    text: 'text-dark-secondary',
    energy: 0.6
  },
  thinking: {
    label: 'THINKING',
    dot: 'bg-dark-tertiary',
    text: 'text-dark-tertiary',
    energy: 0.16
  },
  speaking: {
    label: 'SPEAKING',
    dot: 'bg-dark-primary',
    text: 'text-dark-primary',
    energy: 1
  }
};

function formatClock(timestamp: string): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

interface VoiceScreenProps {
  app: AtomApp;
  /** Hide the full screen but keep the Live session running as a floating pill. */
  onMinimize: () => void;
  /** End the Live session and leave voice mode. */
  onEnd: () => void;
  onOpenConfig: () => void;
}

export function VoiceScreen({ app, onMinimize, onEnd, onOpenConfig }: VoiceScreenProps) {
  const [seconds, setSeconds] = useState(0);
  const state = VOICE_STATE[app.status] ?? VOICE_STATE.idle;
  const active = app.audio.micActive;
  const data = app.store.data;
  const activeSession = data.settings.activeSessionId
    ? data.sessions.find((s) => s.id === data.settings.activeSessionId)
    : undefined;
  const recent = activeSession?.messages.slice(-4) ?? [];
  const hasApiKey = app.hasApiKey;

  useEffect(() => {
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  const energy =
    app.status === 'speaking'
      ? Math.min(1, 0.12 + app.audio.level * 1.15)
      : app.status === 'listening'
        ? Math.min(1, 0.06 + app.audio.level * 0.85)
        : Math.min(1, state.energy * 0.4);

  const end = () => {
    app.stopLiveVoice();
    onEnd();
  };

  return (
    <div className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[430px] flex-col justify-between bg-black py-gutter-lg">
      <header className="relative flex items-start justify-between px-gutter-lg safe-top">
        <div className="pt-1.5">
          <span className="font-mono text-label-sm tabular-nums tracking-widest text-dark-primary">
            {mm}:{ss}
          </span>
        </div>

        <button
          type="button"
          onClick={app.triggerBargeIn}
          className="amoled-status-pill flex items-center gap-gutter-xs rounded-full px-gutter-md py-1.5 transition-colors hover:border-dark-primary"
        >
          <span className={`h-1.5 w-1.5 rounded-full ${state.dot}`} />
          <span className={`font-mono text-label-sm uppercase ${state.text}`}>{state.label}</span>
        </button>

        <div className="flex flex-col items-center gap-gutter-sm">
          <button
            type="button"
            onClick={app.audio.toggleMicMute}
            aria-label={app.audio.micMuted ? 'Unmute microphone' : 'Mute microphone'}
            className={`amoled-control-pill flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:border-dark-primary ${
              app.audio.micMuted ? 'text-dark-error' : 'text-dark-primary'
            }`}
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              {app.audio.micMuted ? 'mic_off' : 'mic'}
            </span>
          </button>
          <button
            type="button"
            onClick={app.audio.toggleSpeakerMute}
            aria-label={app.audio.speakerMuted ? 'Unmute speaker' : 'Mute speaker'}
            className={`amoled-control-pill flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:border-dark-primary ${
              app.audio.speakerMuted ? 'text-dark-on-surface-variant' : 'text-dark-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              {app.audio.speakerMuted ? 'volume_off' : 'volume_up'}
            </span>
          </button>
          <button
            type="button"
            onClick={onMinimize}
            aria-label="Minimize voice session"
            className="amoled-control-pill flex h-10 w-10 items-center justify-center rounded-full text-dark-on-surface-variant transition-colors hover:text-dark-on-surface"
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              picture_in_picture_alt
            </span>
          </button>
          <button
            type="button"
            onClick={end}
            aria-label="End voice session"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-dark-error/45 bg-dark-error-container/75 text-dark-error transition-colors hover:bg-dark-error-container"
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              call_end
            </span>
          </button>
        </div>
      </header>

      <div className="flex w-full flex-1 flex-col items-center justify-center">
        <RibbonCanvas energy={energy} active={active} />
        {!active && (
          <div className="mt-gutter-md flex max-w-[320px] flex-col items-center gap-gutter-sm px-gutter-lg text-center">
            {hasApiKey ? (
              <button
                type="button"
                onClick={() => void app.startLiveVoice()}
                className="flex items-center gap-gutter-sm rounded-full bg-dark-primary-container px-gutter-lg py-3 font-label text-label-lg font-semibold text-dark-on-primary-container"
              >
                <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                  mic
                </span>
                Start Voice Session
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenConfig}
                className="flex items-center gap-gutter-sm rounded-full bg-warning/20 px-gutter-lg py-3 font-label text-label-lg font-semibold text-warning"
              >
                <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                  key
                </span>
                Add API key to talk
              </button>
            )}
          </div>
        )}
        {app.audio.micError && (
          <p className="mt-gutter-sm max-w-[300px] text-center font-body text-body-sm text-dark-error">
            {app.audio.micError}
          </p>
        )}
        {app.error && (
          <p className="mt-gutter-sm max-w-[300px] text-center font-body text-body-sm text-dark-error">
            {app.error}
          </p>
        )}
      </div>

      <section
        aria-label="Voice transcript"
        className="mx-auto flex h-[36vh] w-full max-w-[330px] flex-col justify-end px-gutter-lg pb-gutter-sm"
      >
        <div className="transcript-fade no-scrollbar flex flex-col gap-gutter-md overflow-y-auto pr-1">
          {!active && !app.liveUserText && !app.liveModelText && recent.length === 0 && (
            <p className="font-body text-body-md leading-relaxed text-dark-on-surface-variant">
              Tap Start Voice Session for a live, hands-free conversation. ATOM can add tasks and
              schedule events just by talking.
            </p>
          )}

          {!active &&
            recent.map((message) => (
              <div
                key={message.id}
                className={`max-w-[86%] ${message.role === 'user' ? 'self-end text-right' : 'self-start'}`}
              >
                <p
                  className={`font-body text-body-md leading-relaxed ${
                    message.role === 'user' ? 'text-dark-primary/80' : 'text-dark-on-surface'
                  }`}
                >
                  {message.text}
                </p>
                <span className="font-mono text-mono-xs text-dark-on-surface-variant">
                  {formatClock(message.timestamp)}
                </span>
              </div>
            ))}

          {app.liveModelText && (
            <div className="max-w-[86%] self-start">
              <p className="font-body text-body-md leading-relaxed text-dark-on-surface">
                {app.liveModelText}
              </p>
            </div>
          )}
          {app.liveUserText && (
            <div className="max-w-[86%] self-end text-right">
              <p className="font-body text-body-md italic leading-relaxed text-dark-primary/80">
                {app.liveUserText}
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
