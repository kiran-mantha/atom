import { useEffect, useState } from 'react';
import type { AtomApp } from '../hooks/useAtomApp';
import { getTheme } from '../lib/themes';
import { BotanicalPetals } from './BotanicalPetals';
import { EditorialHalo } from './EditorialHalo';
import { KyotoEnsoWave } from './KyotoEnsoWave';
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
  const themeId = app.store.data.settings.themeId;
  const theme = getTheme(themeId);
  const isNothing = theme.id === 'nothing';
  const state = VOICE_STATE[app.status] ?? VOICE_STATE.idle;
  const active = app.audio.micActive;
  const hasApiKey = app.hasApiKey;

  useEffect(() => {
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Keep the screen awake and unlocked while voice mode is active.
  useEffect(() => {
    let sentinel: WakeLockSentinel | null = null;
    let isMounted = true;

    const acquire = async () => {
      try {
        if (isMounted && 'wakeLock' in navigator && document.visibilityState === 'visible') {
          sentinel = await navigator.wakeLock.request('screen');
        }
      } catch {
        // Ignore if Wake Lock API is unsupported or denied by the OS.
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible' && !sentinel) {
        void acquire();
      }
    };

    void acquire();
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      isMounted = false;
      document.removeEventListener('visibilitychange', onVisibility);
      if (sentinel) {
        void sentinel.release().catch(() => {});
        sentinel = null;
      }
    };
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

  const startOrKeyCta = !active && (
    <div className="mt-gutter-sm flex max-w-[320px] flex-col items-center gap-gutter-sm px-gutter-md text-center">
      {hasApiKey ? (
        <button
          type="button"
          onClick={() => void app.startLiveVoice()}
          className="flex items-center gap-gutter-sm rounded-full bg-dark-primary-container px-gutter-lg py-2.5 font-label text-label-lg font-semibold text-dark-on-primary-container"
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
          className="flex items-center gap-gutter-sm rounded-full bg-warning/20 px-gutter-lg py-2.5 font-label text-label-lg font-semibold text-warning"
        >
          <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
            key
          </span>
          Add API key to talk
        </button>
      )}
    </div>
  );

  const errorBlock = (
    <>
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
    </>
  );

  const transcriptList = (
    <div className="transcript-fade no-scrollbar flex flex-col gap-gutter-md overflow-y-auto pr-1">
      {!active && !app.liveUserText && !app.liveModelText && (
        <p
          className={
            isNothing
              ? 'font-headline text-body-md leading-relaxed text-[#71717A]'
              : 'font-body text-body-md leading-relaxed text-dark-on-surface-variant'
          }
        >
          Tap Start Voice Session for a live, hands-free conversation. ATOM can add tasks and
          schedule events just by talking.
        </p>
      )}
      {app.liveModelText && (
        <div className={isNothing ? 'mx-auto max-w-[92%]' : 'max-w-[86%] self-start'}>
          <p
            className={
              isNothing
                ? 'font-headline text-body-md leading-relaxed text-[#F4F4F0]'
                : 'font-body text-body-md leading-relaxed text-dark-on-surface'
            }
          >
            {app.liveModelText}
          </p>
        </div>
      )}
      {app.liveUserText && (
        <div
          className={
            isNothing ? 'mx-auto max-w-[92%]' : 'max-w-[86%] self-end text-right'
          }
        >
          <p
            className={
              isNothing
                ? 'font-headline text-body-md italic leading-relaxed text-[#A1A1AA]'
                : 'font-body text-body-md italic leading-relaxed text-dark-primary/90'
            }
          >
            {app.liveUserText}
          </p>
        </div>
      )}
    </div>
  );

  // 0. Warm Editorial (Theme 09): Gold halo visualizer + centered quote + pill footer
  if (theme.id === 'editorial') {
    return (
      <div
        className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[430px] flex-col justify-between px-gutter-lg pt-gutter-lg"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 1.5rem)' }}
      >
        <header className="flex items-center justify-between safe-top">
          <span className="font-display text-headline-md text-[#EFE7DE]">Atom</span>
          <button
            type="button"
            onClick={app.triggerBargeIn}
            className="rounded-full bg-[#26201C] px-3 py-1 font-mono text-mono-xs tabular-nums text-[#D4A373]"
          >
            {mm}:{ss} · {state.label}
          </button>
        </header>

        <main className="flex flex-1 flex-col items-center justify-center">
          <div className="relative flex w-full flex-col items-center">
            <EditorialHalo energy={energy} active={active} />
            <div
              className="no-scrollbar absolute inset-x-0 top-full mt-gutter-lg flex max-h-[24vh] flex-col items-center gap-gutter-sm overflow-y-auto text-center"
            >
              <div className="flex max-w-xs flex-col items-center gap-gutter-sm text-center">
                {app.liveModelText ? (
                  <p className="font-display text-headline-md leading-snug text-[#EFE7DE]">
                    “{app.liveModelText}”
                  </p>
                ) : (
                  !active &&
                  !app.liveUserText && (
                    <p className="font-body text-body-sm leading-relaxed text-[#A89B8E]">
                      Tap Start Voice Session for a live, hands-free conversation.
                    </p>
                  )
                )}
                {app.liveUserText && (
                  <p className="font-body text-body-sm italic leading-relaxed text-[#A89B8E]">
                    {app.liveUserText}
                  </p>
                )}
              </div>
              {startOrKeyCta}
              {errorBlock}
            </div>
          </div>
        </main>

        <footer className="flex items-center justify-around rounded-full border border-[#382F29] bg-[#221D1A] p-2.5">
          <button
            type="button"
            onClick={app.audio.toggleMicMute}
            aria-label={app.audio.micMuted ? 'Unmute microphone' : 'Mute microphone'}
            className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
              app.audio.micMuted
                ? 'bg-[#7F1D1D] text-white'
                : 'bg-[#D4A373] text-[#161311] hover:bg-[#E0B184]'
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
            className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
              app.audio.speakerMuted
                ? 'text-[#8A7D70] hover:text-[#C8BEB4]'
                : 'text-[#C8BEB4] hover:text-[#EFE7DE]'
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
            className="flex h-11 w-11 items-center justify-center rounded-full text-[#C8BEB4] transition-colors hover:text-[#EFE7DE]"
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              picture_in_picture_alt
            </span>
          </button>
          <button
            type="button"
            onClick={end}
            aria-label="End voice session"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-[#7F1D1D] text-white transition-colors hover:bg-[#991B1B]"
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              call_end
            </span>
          </button>
        </footer>
      </div>
    );
  }

  // 0b. Cockpit HUD (Theme 10): Horizon waveform, quote strip, 3-key footer
  if (theme.id === 'cockpit') {
    return (
      <div
        className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[430px] flex-col justify-between gap-gutter-md px-gutter-md pt-gutter-md"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 1rem)' }}
      >
        <header className="safe-top">
          <div className="flex items-center justify-between border border-[#232A27] bg-[#101513] px-gutter-md py-2.5">
            <div className="flex items-center gap-2">
              <span className="h-5 w-1.5 shrink-0 bg-[#F59E0B]" />
              <span className="font-headline text-title-sm uppercase leading-none tracking-widest text-white">
                Voice // HUD
              </span>
            </div>
            <span className="font-mono text-[11px] tabular-nums text-[#10B981]">
              TX · {mm}:{ss}
            </span>
          </div>
        </header>

        <main className="flex flex-1 flex-col justify-center">
          <div className="relative w-full">
            <div className="border border-[#232A27] bg-[#101513] p-3">
              <div className="mb-2 flex justify-between font-mono text-[10px] text-[#6B7280]">
                <span>PITCH: +2.4dB</span>
                <span>GAIN: AUTO</span>
              </div>
              <RibbonCanvas energy={energy} active={active} themeId={themeId} />
            </div>

            <div className="no-scrollbar absolute inset-x-0 top-full mt-gutter-md flex max-h-[28vh] flex-col gap-gutter-md overflow-y-auto">
              <div className="max-h-[22vh] overflow-y-auto border-l-2 border-[#F59E0B] bg-[#161D1A] p-3 font-mono text-body-sm text-[#E5E7EB]">
                {app.liveModelText && <p>“{app.liveModelText}”</p>}
                {app.liveUserText && (
                  <p className={app.liveModelText ? 'mt-1 italic text-[#9CA3AF]' : 'italic'}>
                    “{app.liveUserText}”
                  </p>
                )}
                {!app.liveModelText && !app.liveUserText && (
                  <p className="text-[#9CA3AF]">
                    {active
                      ? 'Listening...'
                      : 'Tap Start Voice Session for a live, hands-free conversation.'}
                  </p>
                )}
              </div>

              {startOrKeyCta}
              {errorBlock}
            </div>
          </div>
        </main>

        <footer className="grid grid-cols-4 divide-x divide-[#232A27] border border-[#232A27] bg-[#101513]">
          <button
            type="button"
            onClick={app.audio.toggleMicMute}
            aria-label={app.audio.micMuted ? 'Unmute microphone' : 'Mute microphone'}
            className={`flex items-center justify-center py-3 transition-colors ${
              app.audio.micMuted ? 'text-[#6B7280]' : 'text-[#F59E0B]'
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
            className={`flex items-center justify-center py-3 transition-colors ${
              app.audio.speakerMuted ? 'text-[#6B7280]' : 'text-[#10B981]'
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
            className="flex items-center justify-center py-3 text-[#9CA3AF] transition-colors hover:text-white"
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              picture_in_picture_alt
            </span>
          </button>
          <button
            type="button"
            onClick={end}
            aria-label="End voice session"
            className="flex items-center justify-center bg-[#7F1D1D] py-3 text-white transition-colors hover:bg-[#991B1B]"
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              call_end
            </span>
          </button>
        </footer>
      </div>
    );
  }

  // 1. Orbital: Classic floating AMOLED layout
  if (theme.id === 'orbital') {
    return (
      <div
        className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[430px] flex-col justify-between bg-transparent pt-gutter-lg"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 1.5rem)' }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(120%_90%_at_50%_-20%,rgb(var(--c-primary)/0.22),rgb(var(--c-secondary)/0.12)_38%,transparent_72%)]"
        />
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
              className={`amoled-control-pill flex h-10 w-10 items-center justify-center rounded-full ${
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
              className={`amoled-control-pill flex h-10 w-10 items-center justify-center rounded-full ${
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
              className="amoled-control-pill flex h-10 w-10 items-center justify-center rounded-full text-dark-on-surface-variant hover:text-dark-on-surface"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                picture_in_picture_alt
              </span>
            </button>
            <button
              type="button"
              onClick={end}
              aria-label="End voice session"
              className="amoled-danger-pill flex h-10 w-10 items-center justify-center rounded-full text-dark-error"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                call_end
              </span>
            </button>
          </div>
        </header>

        <div className="flex w-full flex-1 flex-col items-center justify-center">
          <div className="relative flex w-full flex-col items-center">
            <RibbonCanvas energy={energy} active={active} themeId={themeId} />
            <div className="no-scrollbar absolute inset-x-0 top-full mt-gutter-md flex max-h-[16vh] w-full flex-col items-center gap-gutter-sm overflow-y-auto">
              {startOrKeyCta}
              {errorBlock}
            </div>
          </div>
        </div>

        <section
          aria-label="Voice transcript"
          className="mx-auto flex h-[34vh] w-full max-w-[330px] flex-col justify-end px-gutter-lg pb-gutter-sm"
        >
          {transcriptList}
        </section>
      </div>
    );
  }

  // 1b. Niagara Mint-Sage: Minimal header, centered mint line, borderless bottom transcript, bottom-right controls
  if (theme.id === 'niagara') {
    return (
      <div
        className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[430px] flex-col justify-between bg-transparent px-gutter-lg pt-gutter-lg"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 1.5rem)' }}
      >
        <header className="flex items-center justify-between safe-top">
          <button
            type="button"
            onClick={app.triggerBargeIn}
            className="flex items-center gap-2 font-mono text-label-sm uppercase tracking-wider text-[#86EFAC]"
          >
            <span className="h-2 w-2 rounded-full bg-[#86EFAC]" />
            <span>
              {state.label} · {mm}:{ss}
            </span>
          </button>
        </header>

        <div className="flex w-full flex-1 flex-col items-center justify-center">
          <div className="relative flex w-full flex-col items-center">
            <RibbonCanvas energy={energy} active={active} themeId={themeId} />
            <div className="no-scrollbar absolute inset-x-0 top-full mt-gutter-md flex max-h-[16vh] w-full flex-col items-center gap-gutter-sm overflow-y-auto">
              {startOrKeyCta}
              {errorBlock}
            </div>
          </div>
        </div>

        <div className="relative flex items-end justify-between gap-gutter-md">
          <section
            aria-label="Voice transcript"
            className="flex max-h-[200px] min-w-0 flex-1 flex-col justify-end"
          >
            {transcriptList}
          </section>

          <div className="flex shrink-0 flex-col items-center gap-gutter-sm">
            <button
              type="button"
              onClick={onMinimize}
              aria-label="Minimize voice session"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-[#11161D] text-[#94A3B8] transition-colors hover:text-[#F8FAFC]"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                picture_in_picture_alt
              </span>
            </button>
            <button
              type="button"
              onClick={app.audio.toggleSpeakerMute}
              aria-label={app.audio.speakerMuted ? 'Unmute speaker' : 'Mute speaker'}
              className={`flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-[#11161D] transition-colors ${
                app.audio.speakerMuted ? 'text-[#94A3B8]' : 'text-[#F8FAFC]'
              }`}
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                {app.audio.speakerMuted ? 'volume_off' : 'volume_up'}
              </span>
            </button>
            <button
              type="button"
              onClick={app.audio.toggleMicMute}
              aria-label={app.audio.micMuted ? 'Unmute microphone' : 'Mute microphone'}
              className={`flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-[#11161D] transition-colors ${
                app.audio.micMuted ? 'text-dark-error' : 'text-[#86EFAC]'
              }`}
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                {app.audio.micMuted ? 'mic_off' : 'mic'}
              </span>
            </button>
            <button
              type="button"
              onClick={end}
              aria-label="End voice session"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FB923C] text-[#1C0A00] transition-transform active:scale-95"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                call_end
              </span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 1c. Classic Utility (Theme 02): Oscilloscope grid box + flat olive-slate header & divide-x footer
  if (theme.id === 'utility') {
    return (
      <div
        className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[430px] flex-col border-x border-[#2B3129] bg-[#121512]"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <header className="flex items-center justify-between border-b border-[#333A31] bg-[#1E221D] px-gutter-md py-3 safe-top">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-title-sm text-[#84CC16]" aria-hidden="true">
              graphic_eq
            </span>
            <span className="font-mono text-title-sm font-bold text-white">VOICE_REC</span>
          </div>
          <button
            type="button"
            onClick={app.triggerBargeIn}
            className="border border-[#384036] bg-[#0D0F0C] px-2 py-0.5 font-mono text-mono-xs text-[#EAB308]"
          >
            {mm}:{ss} · {state.label}
          </button>
        </header>

        <main className="flex flex-1 flex-col justify-center p-gutter-md">
          <div className="relative">
            <div className="border border-[#384036] bg-[#0B0D0A] p-3">
              <div className="mb-2 flex items-center justify-between font-mono text-[10px] text-[#A3B19B]">
                <span>CH1: MIC_IN</span>
                <span>16KHZ / PCM</span>
              </div>
              <div className="border border-[#252A23] bg-[#070907]">
                <RibbonCanvas energy={energy} active={active} themeId={themeId} />
              </div>
            </div>

            <div className="no-scrollbar absolute inset-x-0 top-full mt-gutter-md flex max-h-[30vh] flex-col gap-gutter-md overflow-y-auto">
              {startOrKeyCta}
              {errorBlock}
              <section
                aria-label="Voice transcript"
                className="flex max-h-[20vh] min-h-[84px] flex-col justify-end overflow-y-auto border border-[#2B3129] bg-[#181B17] p-3 font-mono text-body-sm text-[#E5E9E3]"
              >
                {transcriptList}
              </section>
            </div>
          </div>
        </main>

        <footer className="grid grid-cols-4 divide-x divide-[#333A31] border-t border-[#333A31] bg-[#1E221D]">
          <button
            type="button"
            onClick={app.audio.toggleMicMute}
            aria-label={app.audio.micMuted ? 'Unmute microphone' : 'Mute microphone'}
            className={`flex flex-col items-center gap-1 py-3.5 ${
              app.audio.micMuted ? 'text-dark-error' : 'text-[#84CC16]'
            }`}
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              {app.audio.micMuted ? 'mic_off' : 'mic'}
            </span>
            <span className="font-mono text-[10px]">{app.audio.micMuted ? 'MUTED' : 'MUTE'}</span>
          </button>
          <button
            type="button"
            onClick={app.audio.toggleSpeakerMute}
            aria-label={app.audio.speakerMuted ? 'Unmute speaker' : 'Mute speaker'}
            className={`flex flex-col items-center gap-1 py-3.5 ${
              app.audio.speakerMuted ? 'text-[#9CA3AF]' : 'text-[#E5E9E3]'
            }`}
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              {app.audio.speakerMuted ? 'volume_off' : 'volume_up'}
            </span>
            <span className="font-mono text-[10px]">SPEAKER</span>
          </button>
          <button
            type="button"
            onClick={onMinimize}
            aria-label="Minimize voice session"
            className="flex flex-col items-center gap-1 py-3.5 text-[#E5E9E3]"
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              picture_in_picture_alt
            </span>
            <span className="font-mono text-[10px]">HIDE</span>
          </button>
          <button
            type="button"
            onClick={end}
            aria-label="End voice session"
            className="flex flex-col items-center gap-1 bg-[#7F1D1D] py-3.5 text-white"
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              call_end
            </span>
            <span className="font-mono text-[10px]">END</span>
          </button>
        </footer>
      </div>
    );
  }

  // 2. Swiss Grid: Strict 2:1 typographic grid + divide-x 4-button dock
  if (theme.id === 'swiss') {
    return (
      <div
        className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[430px] flex-col border-x border-[#0A0A0A] bg-white"
        style={{
          paddingTop: 'env(safe-area-inset-top, 0px)',
          paddingBottom: 'env(safe-area-inset-bottom, 0px)'
        }}
      >
        <header className="flex items-center justify-between border-b-2 border-[#0A0A0A] px-gutter-md py-3">
          <div className="flex items-center gap-2">
            <span className="inline-block h-4 w-4 bg-[#DC2626]" aria-hidden="true" />
            <span className="font-headline text-headline-md font-bold uppercase text-[#0A0A0A]">
              VOICE
            </span>
          </div>
          <span className="font-mono text-body-sm font-bold tabular-nums text-[#0A0A0A]">
            {mm}:{ss}
          </span>
        </header>

        <main className="flex flex-1 flex-col justify-center p-gutter-md">
          <div className="relative">
            <div className="border-2 border-[#0A0A0A] p-gutter-md">
              <RibbonCanvas energy={energy} active={active} themeId={themeId} />
            </div>
            {(app.liveModelText ||
              app.liveUserText ||
              !active ||
              app.audio.micError ||
              app.error) && (
              <div className="no-scrollbar absolute inset-x-0 top-full mt-gutter-md flex max-h-[140px] flex-col gap-2 overflow-y-auto">
                {app.liveModelText && (
                  <p className="text-left font-headline text-headline-md font-bold leading-snug text-[#0A0A0A]">
                    {app.liveModelText}
                  </p>
                )}
                {app.liveUserText && (
                  <p className="text-right font-headline text-headline-md font-bold leading-snug text-[#525252]">
                    {app.liveUserText}
                  </p>
                )}
                {!active && (
                  <div className="flex">
                    {hasApiKey ? (
                      <button
                        type="button"
                        onClick={() => void app.startLiveVoice()}
                        className="inline-flex items-center gap-1.5 bg-[#0A0A0A] px-4 py-2 font-mono text-[11px] uppercase text-white transition-colors hover:bg-[#171717]"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          mic
                        </span>
                        <span>Start session</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={onOpenConfig}
                        className="inline-flex items-center gap-1.5 bg-[#0A0A0A] px-4 py-2 font-mono text-[11px] uppercase text-white transition-colors hover:bg-[#171717]"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          key
                        </span>
                        <span>Add API key</span>
                      </button>
                    )}
                  </div>
                )}
                {app.audio.micError && (
                  <p className="font-body text-body-sm text-[#DC2626]">{app.audio.micError}</p>
                )}
                {app.error && (
                  <p className="font-body text-body-sm text-[#DC2626]">{app.error}</p>
                )}
              </div>
            )}
          </div>
        </main>

        <footer className="grid grid-cols-4 divide-x divide-[#0A0A0A] border-t-2 border-[#0A0A0A] bg-white">
          <button
            type="button"
            onClick={app.audio.toggleMicMute}
            aria-label={app.audio.micMuted ? 'Unmute microphone' : 'Mute microphone'}
            className={`flex items-center justify-center py-4 transition-colors ${
              app.audio.micMuted
                ? 'bg-[#0A0A0A] text-white'
                : 'text-[#0A0A0A] hover:bg-[#F5F5F5]'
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
            className={`flex items-center justify-center py-4 transition-colors ${
              app.audio.speakerMuted
                ? 'bg-[#0A0A0A] text-white'
                : 'text-[#0A0A0A] hover:bg-[#F5F5F5]'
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
            className="flex items-center justify-center py-4 text-[#0A0A0A] transition-colors hover:bg-[#F5F5F5]"
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              picture_in_picture_alt
            </span>
          </button>
          <button
            type="button"
            onClick={end}
            aria-label="End voice session"
            className="flex items-center justify-center bg-[#DC2626] py-4 text-white transition-colors hover:bg-[#B91C1C]"
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              call_end
            </span>
          </button>
        </footer>
      </div>
    );
  }

  // 2b. Liquid Spatial (Theme 07): Prism Glass Ribbon (themes/07/voice.html)
  if (theme.id === 'spatial') {
    return (
      <div
        className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[430px] flex-col justify-between pt-gutter-lg"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 1.5rem)' }}
      >
        <header className="flex items-start justify-between px-gutter-md safe-top">
          <span className="font-mono text-mono-xs tabular-nums text-[#C4B5FD]">
            {mm}:{ss}
          </span>
          <span className="rounded-full !border !border-solid !border-white/[0.16] !bg-[#0E0A16]/85 px-3 py-1 font-mono text-label-sm uppercase text-[#F472B6] backdrop-blur-md">
            ● {state.label}
          </span>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={app.audio.toggleMicMute}
              aria-label={app.audio.micMuted ? 'Unmute microphone' : 'Mute microphone'}
              className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md transition-colors ${
                app.audio.micMuted
                  ? 'border-[#F43F5E]/60 bg-[#F43F5E]/25 text-[#FDA4AF]'
                  : 'border-white/[0.16] bg-[#181224]/50 text-[#E9D5FF]'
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
              className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md transition-colors ${
                app.audio.speakerMuted
                  ? 'border-[#F43F5E]/60 bg-[#F43F5E]/25 text-[#FDA4AF]'
                  : 'border-white/[0.16] bg-[#181224]/50 text-[#E9D5FF]'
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
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.16] bg-[#181224]/50 text-[#E9D5FF] backdrop-blur-md"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                picture_in_picture_alt
              </span>
            </button>
            <button
              type="button"
              onClick={end}
              aria-label="End voice session"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#F43F5E]/60 bg-[#F43F5E]/25 text-[#FDA4AF]"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                call_end
              </span>
            </button>
          </div>
        </header>

        <main className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 flex-col items-center justify-center">
          <div className="relative w-full">
            <div className="w-full">
              <RibbonCanvas energy={energy} active={active} themeId={themeId} />
            </div>
            <div className="no-scrollbar pointer-events-auto absolute inset-x-0 top-full mt-gutter-md flex max-h-[20vh] flex-col items-center gap-gutter-sm overflow-y-auto">
              {startOrKeyCta}
              {errorBlock}
            </div>
          </div>
        </main>

        <footer className="relative z-10 mt-auto max-h-[26vh] overflow-y-auto px-gutter-lg text-center">
          {transcriptList}
        </footer>
      </div>
    );
  }

  // 2c. Phosphor Terminal (Theme 08): FFT Spectrum (themes/08/voice_08_phosphor_spectrum)
  if (theme.id === 'terminal') {
    return (
      <div
        className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[430px] flex-col justify-between px-gutter-md pt-gutter-md"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 1rem)' }}
      >
        <header className="safe-top">
          <div className="flex items-center justify-between border border-[#10B981]/40 bg-[#08120B] px-3 py-2">
            <span className="font-mono text-body-sm font-bold text-[#34D399]">
              VOICE_STREAM::{state.label}
            </span>
            <span className="font-mono text-[11px] tabular-nums text-[#FBBF24]">
              [{mm}:{ss}]
            </span>
          </div>
        </header>

        <main className="flex flex-1 flex-col justify-center">
          <div className="relative">
            <div className="border border-[#10B981]/35 bg-[#070E09] p-3">
              <div className="mb-2 font-mono text-[10px] text-[#34D399]">// FFT_AUDIO_SPECTRUM</div>
              <RibbonCanvas energy={energy} active={active} themeId={themeId} />
            </div>

            <div className="no-scrollbar absolute inset-x-0 top-full mt-gutter-md flex max-h-[30vh] flex-col gap-gutter-sm overflow-y-auto">
              {startOrKeyCta}
              {errorBlock}
              <div className="max-h-[20vh] overflow-y-auto border border-[#10B981]/25 bg-[#08120B] p-3 font-mono text-body-sm text-[#D1FAE5]">
                {transcriptList}
              </div>
            </div>
          </div>
        </main>

        <footer className="grid grid-cols-4 divide-x divide-[#10B981]/30 border border-[#10B981]/40 bg-[#08120B] text-center font-mono text-[11px]">
          <button
            type="button"
            onClick={app.audio.toggleMicMute}
            aria-label={app.audio.micMuted ? 'Unmute microphone' : 'Mute microphone'}
            className={`py-3 font-bold ${app.audio.micMuted ? 'text-[#FBBF24]' : 'text-[#34D399]'}`}
          >
            {app.audio.micMuted ? '[MIC:OFF]' : '[MIC:ON]'}
          </button>
          <button
            type="button"
            onClick={app.audio.toggleSpeakerMute}
            aria-label={app.audio.speakerMuted ? 'Unmute speaker' : 'Mute speaker'}
            className={`py-3 ${app.audio.speakerMuted ? 'text-[#065F46]' : 'text-[#A7F3D0]'}`}
          >
            {app.audio.speakerMuted ? '[SPKR:OFF]' : '[SPKR:ON]'}
          </button>
          <button
            type="button"
            onClick={onMinimize}
            aria-label="Minimize voice session"
            className="py-3 text-[#34D399]"
          >
            [HIDE]
          </button>
          <button
            type="button"
            onClick={end}
            aria-label="End voice session"
            className="bg-[#7F1D1D] py-3 font-bold text-white"
          >
            [END]
          </button>
        </footer>
      </div>
    );
  }

  // 2d. Botanical Sage (Theme 12): serif header + timer pill, petal visualizer, dark pill footer
  if (theme.id === 'botanical') {
    return (
      <div
        className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[430px] flex-col justify-between gap-gutter-md px-gutter-lg"
        style={{
          paddingTop: 'calc(env(safe-area-inset-top, 0px) + 1.5rem)',
          paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 1.5rem)'
        }}
      >
        <header className="flex items-center justify-between">
          <span className="font-headline text-headline-lg font-bold text-[#1E2D24]">Atom</span>
          <span className="rounded-full bg-[#DDE6DA] px-3 py-1 font-mono text-mono-xs tabular-nums text-[#2F4F3E]">
            {mm}:{ss} · {state.label}
          </span>
        </header>

        <main className="flex flex-1 flex-col items-center justify-center">
          <div className="relative flex w-full flex-col items-center">
            <BotanicalPetals
              energy={
                app.status === 'speaking'
                  ? Math.min(0.5, 0.08 + app.audio.level * 0.5)
                  : energy
              }
              active={active}
            />
            <div className="no-scrollbar absolute inset-x-0 top-full mt-gutter-md flex max-h-[24vh] flex-col items-center gap-gutter-md overflow-y-auto text-center">
              {(app.liveModelText || app.liveUserText) && (
                <p className="max-w-xs text-center font-headline text-headline-md font-semibold text-[#1E2D24]">
                  “{app.liveModelText || app.liveUserText}”
                </p>
              )}
              {!active && (
                <div className="flex max-w-[320px] flex-col items-center gap-gutter-sm px-gutter-md text-center">
                  {hasApiKey ? (
                    <button
                      type="button"
                      onClick={() => void app.startLiveVoice()}
                      className="flex items-center gap-gutter-sm rounded-full bg-[#2F4F3E] px-gutter-lg py-2.5 font-body text-body-sm font-medium text-[#F3F4EE] transition-colors hover:bg-[#254031]"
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
                      className="flex items-center gap-gutter-sm rounded-full bg-[#C97A5B]/15 px-gutter-lg py-2.5 font-body text-body-sm font-medium text-[#C97A5B]"
                    >
                      <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                        key
                      </span>
                      Add API key to talk
                    </button>
                  )}
                </div>
              )}
              {errorBlock}
            </div>
          </div>
        </main>

        <footer className="flex items-center justify-around rounded-full bg-[#1E2D24] p-2.5">
          <button
            type="button"
            onClick={app.audio.toggleMicMute}
            aria-label={app.audio.micMuted ? 'Unmute microphone' : 'Mute microphone'}
            className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
              app.audio.micMuted
                ? 'text-[#A7BDB0] hover:text-[#F3F4EE]'
                : 'bg-[#6B8F71] text-white'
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
            className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
              app.audio.speakerMuted
                ? 'text-[#6B8F71]'
                : 'text-[#A7BDB0] hover:text-[#F3F4EE]'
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
            className="flex h-11 w-11 items-center justify-center rounded-full text-[#A7BDB0] transition-colors hover:text-[#F3F4EE]"
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              picture_in_picture_alt
            </span>
          </button>
          <button
            type="button"
            onClick={end}
            aria-label="End voice session"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-[#C97A5B] text-white transition-colors hover:bg-[#B86A4C]"
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              call_end
            </span>
          </button>
        </footer>
      </div>
    );
  }

  // 2f. Kyoto Matcha (Theme 15): enso wave visualizer + 4-key pill dock
  if (theme.id === 'kyoto') {
    const quote = app.liveModelText || app.liveUserText;
    const micStarts = !active;
    return (
      <div
        className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[430px] flex-col justify-between gap-gutter-md px-gutter-lg"
        style={{
          paddingTop: 'calc(env(safe-area-inset-top, 0px) + 1.5rem)',
          paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 1.5rem)'
        }}
      >
        <header className="flex items-center justify-between border-b border-[#292E26] pb-gutter-sm">
          <span className="font-headline text-headline-md text-[#EAE6DF]">Atom</span>
          <button
            type="button"
            onClick={app.triggerBargeIn}
            className="font-mono text-mono-xs tabular-nums text-[#84A96C]"
          >
            {mm}:{ss} · {state.label}
          </button>
        </header>

        <main className="flex flex-1 flex-col items-center justify-center">
          <div className="relative flex w-full justify-center">
            <KyotoEnsoWave energy={energy} active={active} />
            <div className="no-scrollbar absolute inset-x-0 top-full mt-gutter-lg flex max-h-[24vh] flex-col items-center gap-gutter-sm overflow-y-auto px-2">
              {quote && (
                <p className="max-w-xs text-center font-headline text-headline-md leading-snug text-[#EAE6DF]">
                  “{quote}”
                </p>
              )}
              {errorBlock}
            </div>
          </div>
        </main>

        <footer className="flex items-center justify-around rounded-full border border-[#2F352C] bg-[#1B1E1A] p-2.5">
          <button
            type="button"
            onClick={
              micStarts
                ? hasApiKey
                  ? () => void app.startLiveVoice()
                  : onOpenConfig
                : app.audio.toggleMicMute
            }
            aria-label={
              micStarts
                ? hasApiKey
                  ? 'Start voice session'
                  : 'Add API key'
                : app.audio.micMuted
                  ? 'Unmute microphone'
                  : 'Mute microphone'
            }
            className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
              active && app.audio.micMuted
                ? 'border border-[#2F352C] bg-[#212520] text-[#D96B43]'
                : 'bg-[#84A96C] text-[#141613] hover:bg-[#93B87B]'
            }`}
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              {micStarts
                ? hasApiKey
                  ? 'mic'
                  : 'key'
                : app.audio.micMuted
                  ? 'mic_off'
                  : 'mic'}
            </span>
          </button>
          <button
            type="button"
            onClick={app.audio.toggleSpeakerMute}
            aria-label={app.audio.speakerMuted ? 'Unmute speaker' : 'Mute speaker'}
            className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
              app.audio.speakerMuted
                ? 'text-[#D96B43]'
                : 'text-[#B9B4AA] hover:text-[#EAE6DF]'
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
            className="flex h-11 w-11 items-center justify-center rounded-full text-[#B9B4AA] transition-colors hover:text-[#EAE6DF]"
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              picture_in_picture_alt
            </span>
          </button>
          <button
            type="button"
            onClick={end}
            aria-label="End voice session"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-[#D96B43] text-[#141613] transition-colors hover:bg-[#E07A53]"
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              call_end
            </span>
          </button>
        </footer>
      </div>
    );
  }

  // 2d. TE Synth (Theme 11): TP-7 header, centered OLED tape screen, circular key footer
  if (theme.id === 'synth') {
    return (
      <div
        className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[430px] flex-col justify-between gap-gutter-md px-gutter-md"
        style={{
          paddingTop: 'calc(env(safe-area-inset-top, 0px) + 1.5rem)',
          paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 1.5rem)'
        }}
      >
        <header className="flex items-center justify-between rounded-md border border-[#C5C1B8] bg-[#DCD9D2] px-gutter-md py-2.5">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-[#FF5500]" />
            <span className="font-mono text-title-sm font-bold text-[#1C1C1A]">TP-7 // VOICE</span>
          </div>
          <button
            type="button"
            onClick={app.triggerBargeIn}
            className="rounded-sm bg-[#222220] px-2 py-0.5 font-mono text-[11px] tabular-nums text-[#EAB308]"
          >
            {mm}:{ss}
          </button>
        </header>

        <main className="flex flex-1 flex-col justify-center">
          <div className="relative">
            <div className="flex flex-col gap-gutter-sm rounded-md border-2 border-[#383834] bg-[#1D1D1B] p-gutter-md">
              <div className="flex justify-between font-mono text-[10px] text-[#9A9A92]">
                <span>TAPE: A1</span>
                <span className="text-[#FF5500]">● REC</span>
              </div>
              <RibbonCanvas energy={energy} active={active} themeId={themeId} />
            </div>

            <div className="no-scrollbar absolute inset-x-0 top-full mt-gutter-md flex max-h-[28vh] flex-col gap-gutter-md overflow-y-auto">
              {(app.liveModelText || app.liveUserText) && (
                <div className="rounded-sm border border-[#C5C1B8] bg-[#F5F4F0] p-3 font-mono text-body-sm text-[#1C1C1A]">
                  {`“${app.liveModelText || app.liveUserText}”`}
                </div>
              )}
              {startOrKeyCta}
              {errorBlock}
            </div>
          </div>
        </main>

        <footer className="flex items-center justify-around rounded-md border border-[#C5C1B8] bg-[#DCD9D2] p-3">
          <button
            type="button"
            onClick={app.audio.toggleMicMute}
            aria-label={app.audio.micMuted ? 'Unmute microphone' : 'Mute microphone'}
            className={`te-key flex h-12 w-12 items-center justify-center rounded-full transition-colors ${
              app.audio.micMuted
                ? 'bg-[#1D1D1B] text-[#FF5500]'
                : 'bg-[#F5F4F0] text-[#1C1C1A]'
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
            className={`te-key flex h-12 w-12 items-center justify-center rounded-full transition-colors ${
              app.audio.speakerMuted
                ? 'bg-[#1D1D1B] text-[#FF5500]'
                : 'bg-[#F5F4F0] text-[#1C1C1A]'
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
            className="te-key flex h-12 w-12 items-center justify-center rounded-full bg-[#F5F4F0] text-[#1C1C1A] transition-colors"
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              picture_in_picture_alt
            </span>
          </button>
          <button
            type="button"
            onClick={end}
            aria-label="End voice session"
            className="te-key-orange flex h-12 w-12 items-center justify-center rounded-full bg-[#FF5500] text-white transition-colors hover:bg-[#E64D00]"
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              call_end
            </span>
          </button>
        </footer>
      </div>
    );
  }

  // 2e. Cyberpunk Crimson Gold (Theme 13): dual-wave visualizer + crimson/gold deck
  if (theme.id === 'cyberpunk') {
    const quote = app.liveModelText || app.liveUserText;
    return (
      <div
        className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[430px] flex-col justify-between px-gutter-md"
        style={{
          paddingTop: 'calc(env(safe-area-inset-top, 0px) + 1rem)',
          paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 1rem)'
        }}
      >
        <header className="cyber-chamfer flex items-center justify-between border border-[#FF1E56]/50 bg-[#160B14] px-gutter-md py-2.5">
          <span className="font-headline text-headline-md font-bold tracking-widest text-white">
            VOICE // 2077
          </span>
          <button
            type="button"
            onClick={app.triggerBargeIn}
            className="font-mono text-[11px] tabular-nums text-[#FFAC41]"
          >
            [LIVE {mm}:{ss}]
          </button>
        </header>

        <main className="flex flex-1 flex-col justify-center">
          <div className="relative">
            <div className="cyber-chamfer border border-[#FF1E56]/45 bg-[#120911] p-gutter-md">
              <RibbonCanvas energy={energy} active={active} themeId={themeId} />
            </div>

            <div className="no-scrollbar absolute inset-x-0 top-full mt-gutter-md flex max-h-[28vh] flex-col gap-gutter-md overflow-y-auto">
              <div className="border-l-4 border-[#FF1E56] bg-[#1A0D18] p-3 font-mono text-body-sm text-white">
                {quote ? (
                  <p>“{quote}”</p>
                ) : (
                  active && !app.audio.micMuted && app.status !== 'idle' ? (
                    <p className="text-[#9D6B82]">Listening...</p>
                  ) : null
                )}
              </div>
              {!active && (
                <div className="flex justify-center">
                  {hasApiKey ? (
                    <button
                      type="button"
                      onClick={() => void app.startLiveVoice()}
                      className="flex items-center gap-2 bg-[#FFAC41] px-gutter-lg py-2.5 font-mono text-[11px] font-bold uppercase text-[#09060A] transition-colors hover:bg-[#FFC46B]"
                    >
                      <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                        mic
                      </span>
                      START_SESSION
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onOpenConfig}
                      className="flex items-center gap-2 border border-[#FFAC41]/60 bg-[#09060A] px-gutter-lg py-2.5 font-mono text-[11px] font-bold uppercase text-[#FFAC41] transition-colors hover:border-[#FFAC41]"
                    >
                      <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                        key
                      </span>
                      ADD_API_KEY
                    </button>
                  )}
                </div>
              )}
              {errorBlock}
            </div>
          </div>
        </main>

        <footer className="grid grid-cols-4 divide-x divide-[#FF1E56]/30 border-t-2 border-[#FF1E56] bg-[#120911]">
          <button
            type="button"
            onClick={app.audio.toggleMicMute}
            aria-label={app.audio.micMuted ? 'Unmute microphone' : 'Mute microphone'}
            className={`flex items-center justify-center py-3 transition-colors ${
              app.audio.micMuted ? 'text-[#FF1E56]' : 'text-[#FFAC41]'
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
            className={`flex items-center justify-center py-3 transition-colors ${
              app.audio.speakerMuted ? 'text-[#9D6B82]' : 'text-white'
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
            className="flex items-center justify-center py-3 text-[#9D6B82] transition-colors hover:text-white"
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              picture_in_picture_alt
            </span>
          </button>
          <button
            type="button"
            onClick={end}
            aria-label="End voice session"
            className="flex items-center justify-center bg-[#FF1E56] py-3 text-white transition-colors hover:bg-[#FF3B6B]"
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              call_end
            </span>
          </button>
        </footer>
      </div>
    );
  }

  // 3. Nothing OS & TE Synth: Hardware hero display + tactile bottom deck
  const isHardware = theme.id === 'nothing';
  // 4. Cyberpunk: Telemetry HUD + docked bottom deck (already returned above)
  const isTelemetry = false;
  // 5. Brutalist
  const isBrutal = theme.id === 'brutalist';
  const isEink = theme.id === 'eink';
  const isMaterial = theme.id === 'material';
  const showTranscriptControls = isNothing || isEink || isBrutal;

  return (
    <div
      className={`relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[430px] flex-col justify-between ${
        isNothing ? 'gap-3 px-gutter-md pt-gutter-lg' : 'gap-gutter-sm px-2.5 pt-gutter-md'
      }`}
      style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 1rem)' }}
    >
      {/* Theme-matched Top Header */}
      <header className="safe-top">
        {theme.id === 'brutalist' ? (
          <div className="flex items-center justify-between rounded-sm border-2 border-[#111111] bg-[#D9F99D] px-gutter-md py-2.5 shadow-[4px_4px_0_#111111]">
            <div className="flex items-center gap-2">
              <span className="font-headline text-headline-md font-bold text-[#111111]">
                Voice Mode
              </span>
              <span className="border-2 border-[#111111] bg-[#FDE047] px-2 py-0.5 font-mono text-[10px] uppercase text-[#111111]">
                {state.label}
              </span>
            </div>
            <span className="font-mono text-body-sm tabular-nums text-[#111111]">
              {mm}:{ss}
            </span>
          </div>
        ) : theme.id === 'material' ? (
          <div className="flex items-center justify-between rounded-full border border-white/10 bg-[#1E1C22] px-4 py-2.5">
            <div className="flex items-center gap-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#D0BCFF]" />
              <span className="font-headline text-title-sm font-semibold text-[#E6E0E9]">
                Voice Mode
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="rounded-full border border-[#D0BCFF]/40 bg-[#2B2930] px-2.5 py-0.5 font-mono text-[10px] uppercase text-[#D0BCFF]">
                {state.label}
              </span>
              <span className="font-mono text-mono-xs tabular-nums text-[#CAC4D0]">
                {mm}:{ss}
              </span>
            </div>
          </div>
        ) : theme.id === 'eink' ? (
          <div className="flex items-center justify-between rounded-xl border border-[#D6CFC2] bg-[#EFE9DC] px-4 py-2.5">
            <div className="flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-[#57534E]" />
              <span className="font-headline text-headline-md text-[#1C1917]">Voice Mode</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="rounded-full border border-[#C6BEB0] bg-[#F5F1E8] px-2.5 py-0.5 font-mono text-mono-xs uppercase text-[#57534E]">
                {state.label}
              </span>
              <span className="font-mono text-mono-xs tabular-nums text-[#57534E]">
                {mm}:{ss}
              </span>
            </div>
          </div>
        ) : theme.id === 'nothing' ? (
          <div className="flex items-center justify-between rounded-2xl bg-[#F4F4F0] px-gutter-md py-3 text-[#0D0D0F]">
            <div>
              <span className="block font-mono text-[10px] uppercase tracking-widest text-[#52525B]">
                ATOM // VOICE
              </span>
              <h1 className="font-headline text-headline-md tracking-wider text-[#0D0D0F]">
                {state.label}
              </h1>
            </div>
            <button
              type="button"
              onClick={app.triggerBargeIn}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-[#0D0D0F] font-mono text-[11px] font-bold tabular-nums text-[#F4F4F0]"
            >
              {mm}:{ss}
            </button>
          </div>
        ) : (
          <div
            className={`smoked-glass-panel flex items-center justify-between gap-gutter-sm rounded-lg px-gutter-md py-gutter-sm ${
              isBrutal ? '!bg-[#D9F99D] !text-[#111111]' : ''
            }`}
          >
            <div className="flex items-center gap-gutter-sm">
              <span className={`h-2 w-2 rounded-full ${state.dot}`} />
              <span className="font-headline text-headline-md text-dark-on-surface">
                Voice Mode
              </span>
            </div>
            <div className="flex items-center gap-gutter-xs">
              <button
                type="button"
                onClick={app.triggerBargeIn}
                className="rounded-full border border-dark-outline-variant px-2.5 py-0.5 font-mono text-label-sm uppercase text-dark-primary"
              >
                {state.label}
              </button>
              <span className="font-mono text-label-sm tabular-nums text-dark-on-surface-variant">
                {mm}:{ss}
              </span>
            </div>
          </div>
        )}
      </header>

      {/* Optional Telemetry Strip for HUD / Terminal / Cockpit / Cyberpunk */}
      {isTelemetry && (
        <div className="grid grid-cols-3 gap-gutter-xs">
          <div className="smoked-glass-subcard rounded-sm px-2.5 py-1.5">
            <span className="block font-mono text-[9px] uppercase text-dark-on-surface-variant">
              LINK
            </span>
            <span className="font-mono text-body-sm font-bold text-dark-primary">
              {active ? 'ONLINE' : 'IDLE'}
            </span>
          </div>
          <div className="smoked-glass-subcard rounded-sm px-2.5 py-1.5">
            <span className="block font-mono text-[9px] uppercase text-dark-on-surface-variant">
              MIC
            </span>
            <span className="font-mono text-body-sm font-bold text-dark-secondary">
              {app.audio.micMuted ? 'MUTED' : 'OPEN'}
            </span>
          </div>
          <div className="smoked-glass-subcard rounded-sm px-2.5 py-1.5">
            <span className="block font-mono text-[9px] uppercase text-dark-on-surface-variant">
              AUDIO
            </span>
            <span className="font-mono text-body-sm font-bold text-dark-tertiary">
              {app.audio.speakerMuted ? 'OFF' : 'ON'}
            </span>
          </div>
        </div>
      )}

      {/* Visualizer Container */}
      {isBrutal ? (
        <main className="flex flex-1 flex-col justify-center">
          <div className="relative -translate-y-[5vh]">
            <div className="flex flex-col items-center justify-center overflow-hidden rounded-sm border-2 border-[#111111] bg-white p-gutter-md shadow-[4px_4px_0_#111111]">
              <RibbonCanvas energy={energy} active={active} themeId={themeId} />
            </div>
            <section
              aria-label="Voice transcript"
              className="no-scrollbar absolute inset-x-0 top-full mt-gutter-md flex h-[12vh] flex-col justify-between gap-1 overflow-y-auto rounded-sm border-2 border-[#111111] bg-[#FFFDF9] p-gutter-sm shadow-[4px_4px_0_#111111]"
            >
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#52525B]">
                LIVE TRANSCRIPT
              </span>
              {transcriptList}
              {(!active || app.audio.micError || app.error) && (
                <div className="flex flex-col items-center gap-gutter-sm">
                  {startOrKeyCta}
                  {errorBlock}
                </div>
              )}
            </section>
          </div>
        </main>
      ) : isMaterial ? (
        <div className="flex flex-1 flex-col overflow-hidden rounded-[28px] border border-white/10 bg-[#1E1C22] p-5">
          <div className="flex min-h-0 flex-1 items-center justify-center">
            <RibbonCanvas energy={energy} active={active} themeId={themeId} />
          </div>
          <div className="no-scrollbar mt-4 flex h-[20vh] min-h-[96px] shrink-0 flex-col gap-2 overflow-y-auto">
            <div className="w-full rounded-[20px] border border-white/10 bg-[#25232A] px-4 py-3 text-center">
              {transcriptList}
            </div>
            {startOrKeyCta}
            {errorBlock}
          </div>
        </div>
      ) : (
        <div
          className={`flex flex-col items-center justify-center overflow-hidden ${
            isNothing
              ? 'flex-1 rounded-2xl border border-dashed border-white/[0.15] bg-[#111114] p-4'
              : isEink
                ? 'flex-1 gap-gutter-lg'
                : isBrutal
                  ? 'my-auto rounded-sm border-2 border-[#111111] bg-white p-gutter-md shadow-[4px_4px_0_#111111]'
                  : 'smoked-glass-panel rounded-lg py-2'
          }`}
        >
          <RibbonCanvas energy={energy} active={active} themeId={themeId} />
          {!showTranscriptControls && (
            <>
              {startOrKeyCta}
              {errorBlock}
            </>
          )}
        </div>
      )}

      {/* Transcript Area */}
      {!isMaterial && !isBrutal && (
        <section
          aria-label="Voice transcript"
          className={
            isNothing
              ? 'flex h-[22vh] min-h-0 flex-col justify-center overflow-y-auto rounded-2xl border border-dashed border-white/[0.15] bg-[#161618] px-gutter-md py-4 text-center'
              : isEink
                ? 'flex h-[22vh] min-h-0 flex-col justify-center overflow-y-auto px-gutter-md py-2 text-center'
                : isBrutal
                  ? 'mb-auto flex h-[24vh] min-h-[110px] flex-col justify-between gap-2 overflow-y-auto rounded-sm border-2 border-[#111111] bg-[#FFFDF9] p-gutter-md shadow-[4px_4px_0_#111111]'
                  : 'smoked-glass-panel flex min-h-0 flex-1 flex-col justify-end rounded-lg p-gutter-md'
          }
        >
          {isBrutal && (
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#52525B]">
              LIVE TRANSCRIPT
            </span>
          )}
          {transcriptList}
          {showTranscriptControls && (
            <div className="mt-2 flex flex-col items-center gap-gutter-sm">
              {startOrKeyCta}
              {errorBlock}
            </div>
          )}
        </section>
      )}

      {/* Thumb-reachable Bottom Control Dock */}
      <div
        className={
          isNothing
            ? 'grid grid-cols-4 gap-2 rounded-2xl border border-white/[0.15] bg-[#161618] p-2'
            : isBrutal
              ? 'grid grid-cols-4 gap-2 rounded-sm border-2 border-[#111111] bg-white p-3 shadow-[4px_4px_0_#111111]'
              : `atom-nav-dock grid grid-cols-4 gap-2 p-2 ${
                  theme.navStyle === 'floating-pill' ? 'rounded-full' : 'rounded-md'
                }`
        }
      >
        <button
          type="button"
          onClick={app.audio.toggleMicMute}
          aria-label={app.audio.micMuted ? 'Unmute microphone' : 'Mute microphone'}
          className={
            isNothing
              ? `flex flex-col items-center justify-center gap-1 rounded-xl border py-2.5 font-mono text-[10px] uppercase transition-colors ${
                  app.audio.micMuted
                    ? 'border-[#D71921]/40 bg-[#2A1214] text-[#D71921]'
                    : 'border-white/[0.10] bg-[#1E1E22] text-[#F4F4F0]'
                }`
              : isBrutal
                ? `flex flex-col items-center justify-center gap-1 rounded-sm border-2 border-[#111111] py-2.5 font-mono text-[10px] uppercase text-[#111111] shadow-[2px_2px_0_#111111] ${
                    app.audio.micMuted ? 'bg-[#FEE2E2]' : 'bg-[#D9F99D]'
                  }`
                : `flex flex-col items-center justify-center gap-0.5 rounded-sm py-2 font-mono text-[10px] uppercase transition-colors ${
                    app.audio.micMuted
                      ? 'bg-dark-error-container/60 text-dark-error'
                      : isHardware
                        ? 'tray-glass-idle text-dark-on-surface'
                        : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                  }`
          }
        >
          <span
            className={`material-symbols-outlined ${isNothing ? 'text-[18px]' : 'text-title-sm'}`}
            aria-hidden="true"
          >
            {app.audio.micMuted ? 'mic_off' : 'mic'}
          </span>
          {app.audio.micMuted ? 'Muted' : 'Mic'}
        </button>
        <button
          type="button"
          onClick={app.audio.toggleSpeakerMute}
          aria-label={app.audio.speakerMuted ? 'Unmute speaker' : 'Mute speaker'}
          className={
            isNothing
              ? `flex flex-col items-center justify-center gap-1 rounded-xl border border-white/[0.10] bg-[#1E1E22] py-2.5 font-mono text-[10px] uppercase transition-colors ${
                  app.audio.speakerMuted ? 'text-[#71717A]' : 'text-[#F4F4F0]'
                }`
              : isBrutal
                ? `flex flex-col items-center justify-center gap-1 rounded-sm border-2 border-[#111111] py-2.5 font-mono text-[10px] uppercase text-[#111111] shadow-[2px_2px_0_#111111] ${
                    app.audio.speakerMuted ? 'bg-[#EAE1CE]' : 'bg-[#FDE047]'
                  }`
                : `flex flex-col items-center justify-center gap-0.5 rounded-sm py-2 font-mono text-[10px] uppercase transition-colors ${
                    app.audio.speakerMuted
                      ? 'bg-dark-surface-container-highest text-dark-on-surface-variant'
                      : isHardware
                        ? 'tray-glass-idle text-dark-on-surface'
                        : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                  }`
          }
        >
          <span
            className={`material-symbols-outlined ${isNothing ? 'text-[18px]' : 'text-title-sm'}`}
            aria-hidden="true"
          >
            {app.audio.speakerMuted ? 'volume_off' : 'volume_up'}
          </span>
          Audio
        </button>
        <button
          type="button"
          onClick={onMinimize}
          aria-label="Minimize voice session"
          className={
            isNothing
              ? 'flex flex-col items-center justify-center gap-1 rounded-xl border border-white/[0.10] bg-[#1E1E22] py-2.5 font-mono text-[10px] uppercase text-[#F4F4F0] transition-colors'
              : isBrutal
                ? 'flex flex-col items-center justify-center gap-1 rounded-sm border-2 border-[#111111] bg-[#FFF8EE] py-2.5 font-mono text-[10px] uppercase text-[#111111] shadow-[2px_2px_0_#111111]'
                : `flex flex-col items-center justify-center gap-0.5 rounded-sm py-2 font-mono text-[10px] uppercase transition-colors ${
                    isHardware
                      ? 'tray-glass-idle text-dark-on-surface'
                      : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                  }`
          }
        >
          <span
            className={`material-symbols-outlined ${isNothing ? 'text-[18px]' : 'text-title-sm'}`}
            aria-hidden="true"
          >
            picture_in_picture_alt
          </span>
          Hide
        </button>
        <button
          type="button"
          onClick={end}
          aria-label="End voice session"
          className={
            isNothing
              ? 'flex flex-col items-center justify-center gap-1 rounded-xl bg-[#D71921] py-2.5 font-mono text-[10px] font-bold uppercase text-white'
              : isBrutal
                ? 'flex flex-col items-center justify-center gap-1 rounded-sm border-2 border-[#111111] bg-[#FF4D29] py-2.5 font-mono text-[10px] font-bold uppercase text-white shadow-[2px_2px_0_#111111]'
                : 'flex flex-col items-center justify-center gap-0.5 rounded-sm bg-dark-error py-2 font-mono text-[10px] font-bold uppercase text-dark-on-error'
          }
        >
          <span
            className={`material-symbols-outlined ${isNothing ? 'text-[18px]' : 'text-title-sm'}`}
            aria-hidden="true"
          >
            call_end
          </span>
          End
        </button>
      </div>
    </div>
  );
}
