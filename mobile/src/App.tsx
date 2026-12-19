import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Filesystem } from '@capacitor/filesystem';
import { LocalNotifications } from '@capacitor/local-notifications';
import { ConfigScreen } from './components/ConfigScreen';
import { HomeScreen, type CardId } from './components/HomeScreen';
import { MiniVoiceBar } from './components/MiniVoiceBar';
import { Onboarding } from './components/Onboarding';
import { Starfield } from './components/Starfield';
import { ThemeScreen } from './components/ThemeScreen';
import { UpdateModal } from './components/UpdateModal';
import { VoiceScreen } from './components/VoiceScreen';
import { useAtomApp } from './hooks/useAtomApp';
import { useUpdater } from './hooks/useUpdater';
import { applyTheme } from './lib/themes';

type View = 'home' | 'voice' | 'config' | 'themes';

const ONBOARDED_KEY = 'atom.mobile.onboarded';

function readOnboarded(): boolean {
  try {
    return localStorage.getItem(ONBOARDED_KEY) === '1';
  } catch {
    return false;
  }
}

export default function App() {
  const app = useAtomApp();
  const updater = useUpdater();
  const [view, setView] = useState<View>('home');
  const prevViewRef = useRef<View>('home');
  const [activeCard, setActiveCard] = useState<CardId | null>('checklist');
  const [activeChatSessionId, setActiveChatSessionId] = useState<string | null>(null);
  const [onboarded, setOnboarded] = useState(readOnboarded);
  // Voice minimized to the floating pill: session keeps running, app stays usable.
  const [voiceMinimized, setVoiceMinimized] = useState(false);
  const fireflies = app.store.data.settings.fireflies;
  const themeId = app.store.data.settings.themeId;

  useEffect(() => {
    if (!app.store.ready) return;
    applyTheme(themeId);
  }, [app.store.ready, themeId]);

  const finishOnboarding = useCallback(() => {
    try {
      localStorage.setItem(ONBOARDED_KEY, '1');
    } catch {
      // Non-fatal: onboarding repeats next launch if storage is unavailable.
    }
    setOnboarded(true);
  }, []);

  const openVoice = useCallback(() => {
    if (view !== 'voice') prevViewRef.current = view;
    // Kick off inside the tap gesture so the WebView allows mic capture.
    if (app.hasApiKey) void app.startLiveVoice();
    setVoiceMinimized(false);
    setView('voice');
  }, [app, view]);

  const minimizeVoice = useCallback(() => {
    // Only float a pill when a session is actually running; otherwise there is
    // nothing to keep alive.
    if (app.audio.micActive || app.status !== 'idle') setVoiceMinimized(true);
    setView(prevViewRef.current);
  }, [app]);

  const endVoice = useCallback(() => {
    app.stopLiveVoice();
    setVoiceMinimized(false);
  }, [app]);

  const miniBar = voiceMinimized ? (
    <MiniVoiceBar app={app} onExpand={openVoice} onEnd={endVoice} />
  ) : null;

  // If the session dies on its own, drop the pill; the Home banner shows the error.
  useEffect(() => {
    if (voiceMinimized && !app.audio.micActive && app.status === 'idle') {
      setVoiceMinimized(false);
    }
  }, [app.audio.micActive, app.status, voiceMinimized]);

  useEffect(() => {
    if (!app.store.ready || !Capacitor.isNativePlatform()) return;
    const key = 'atom:permissionsPrompted';
    if (window.localStorage.getItem(key)) return;
    window.localStorage.setItem(key, '1');

    void (async () => {
      await LocalNotifications.requestPermissions().catch(() => {});
      await Filesystem.requestPermissions().catch(() => {});
      try {
        const stream = await navigator.mediaDevices?.getUserMedia({ audio: true });
        stream?.getTracks().forEach((track) => track.stop());
      } catch {
        // User declined or mic unavailable; voice mode will prompt again if needed.
      }
    })();
  }, [app.store.ready]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const handle = CapApp.addListener('backButton', () => {
      if (view === 'themes') {
        setView('config');
        return;
      }
      if (view === 'config') {
        setView('home');
        return;
      }
      if (view === 'voice') {
        minimizeVoice();
        return;
      }
      void CapApp.exitApp();
    });
    return () => {
      void handle.then((listener) => listener.remove());
    };
  }, [view, minimizeVoice]);

  // Leaving the voice screen keeps the Live session alive while minimized; the
  // user ends it explicitly with the call-end button.

  useEffect(() => {
    if (!app.store.ready || !onboarded || !updater.installed) return;
    void updater.autoCheck();
  }, [app.store.ready, onboarded, updater.installed, updater.autoCheck]);

  if (!app.store.ready) {
    return (
      <div className="relative flex min-h-[100dvh] w-full max-w-[430px] flex-col items-center justify-center gap-gutter-md">
        <Starfield variant="space" fireflies={fireflies} themeId={themeId} />
        <img
          src="/atom.svg"
          alt="ATOM"
          className="core-breath relative z-10 h-20 w-20 rounded-lg shadow-[0_0_48px_rgba(56,189,248,0.3)]"
        />
        <span className="relative z-10 font-mono text-label-sm uppercase tracking-[0.3em] text-dark-primary">
          Initializing
        </span>
      </div>
    );
  }

  if (!onboarded) {
    return <Onboarding onDone={finishOnboarding} />;
  }

  let screen: ReactNode;

  if (view === 'voice') {
    screen = (
      <div className="relative min-h-[100dvh] w-full">
        <Starfield variant="amoled" fireflies={fireflies} themeId={themeId} />
        <VoiceScreen
          app={app}
          onMinimize={minimizeVoice}
          onEnd={() => {
            endVoice();
            setView(prevViewRef.current);
          }}
          onOpenConfig={() => setView('config')}
        />
      </div>
    );
  } else if (view === 'themes') {
    screen = (
      <div
        className="relative min-h-[100dvh] w-full"
        style={voiceMinimized ? { paddingTop: 'calc(env(safe-area-inset-top, 0px) + 66px)' } : undefined}
      >
        <Starfield variant="amoled" fireflies={fireflies} themeId={themeId} />
        <ThemeScreen
          activeThemeId={themeId}
          onSelect={(nextThemeId) => app.saveSettings({ themeId: nextThemeId })}
          onClose={() => setView('config')}
        />
        {miniBar}
      </div>
    );
  } else if (view === 'config') {
    screen = (
      <div
        className="relative min-h-[100dvh] w-full"
        style={voiceMinimized ? { paddingTop: 'calc(env(safe-area-inset-top, 0px) + 66px)' } : undefined}
      >
        <Starfield variant="amoled" fireflies={fireflies} themeId={themeId} />
        <ConfigScreen
          app={app}
          onClose={() => setView('home')}
          onOpenThemes={() => setView('themes')}
          updater={updater}
        />
        {miniBar}
      </div>
    );
  } else {
    screen = (
      <div
        className="relative flex h-[100dvh] w-full flex-col overflow-hidden"
        style={voiceMinimized ? { paddingTop: 'calc(env(safe-area-inset-top, 0px) + 66px)' } : undefined}
      >
        <Starfield variant="amoled" fireflies={fireflies} themeId={themeId} />
        <HomeScreen
          app={app}
          activeCard={activeCard}
          setActiveCard={setActiveCard}
          activeChatSessionId={activeChatSessionId}
          setActiveChatSessionId={setActiveChatSessionId}
          onOpenVoice={openVoice}
          onOpenConfig={() => setView('config')}
          voiceMinimized={voiceMinimized}
        />
        {miniBar}
      </div>
    );
  }

  return (
    <>
      {screen}
      {updater.prompt && (
        <UpdateModal
          update={updater.prompt}
          currentVersion={updater.installed?.version ?? ''}
          onDownload={() => updater.openDownload(updater.prompt)}
          onLater={updater.dismissPrompt}
          onSkip={updater.skipPrompt}
        />
      )}
    </>
  );
}
