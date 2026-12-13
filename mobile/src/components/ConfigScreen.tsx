import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { AtomApp } from '../hooks/useAtomApp';
import type { UpdaterController } from '../hooks/useUpdater';
import { DEFAULT_LIVE_MODEL, DEFAULT_TEXT_MODEL, DEFAULT_VOICE } from '../lib/data';
import { getTheme } from '../lib/themes';
import { formatReleaseDate } from '../lib/updater';

const VOICES = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Aoede', 'Leda', 'Orus', 'Zephyr'];

const MODEL_PRESETS = [
  { value: DEFAULT_TEXT_MODEL, label: 'Fast · 3.5 Flash Lite' },
  { value: 'gemini-3.5-flash', label: 'Balanced · 3.5 Flash' },
  { value: 'gemini-3.1-pro', label: 'Pro · 3.1 Pro' }
];

const LIVE_PRESETS = [
  { value: DEFAULT_LIVE_MODEL, label: 'Default · 3.8 Live' },
  { value: 'gemini-4-live', label: 'Gemini 4 Live' }
];

function Section({
  icon,
  tone,
  title,
  subtitle,
  minimal = false,
  squareBadge = false,
  children
}: {
  icon: string;
  tone: string;
  title: string;
  subtitle: string;
  minimal?: boolean;
  squareBadge?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      className={
        minimal
          ? 'flex flex-col gap-gutter-md border-b border-dark-outline-variant/50 pb-gutter-lg'
          : 'smoked-glass-panel flex flex-col gap-gutter-md rounded-lg p-gutter-md'
      }
    >
      <div
        className={`flex items-center gap-gutter-sm ${
          minimal ? '' : 'border-b border-dark-outline-variant/60 pb-gutter-sm'
        }`}
      >
        <div
          className={`flex h-9 w-9 items-center justify-center border ${
            squareBadge ? 'rounded-[2px]' : 'rounded-full'
          } ${tone}`}
        >
          <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
            {icon}
          </span>
        </div>
        <div className="min-w-0">
          <h2 className="font-title text-title-sm text-dark-on-surface">{title}</h2>
          <span className="font-mono text-mono-xs text-dark-on-surface-variant">{subtitle}</span>
        </div>
      </div>
      {children}
    </section>
  );
}

const fieldClass =
  'recessed-glass-input rounded-sm px-gutter-md py-gutter-sm font-body text-body-sm text-dark-on-surface focus:border-dark-primary focus:outline-none';

const labelClass = 'flex flex-col gap-gutter-xs';

interface ConfigScreenProps {
  app: AtomApp;
  onClose: () => void;
  onOpenThemes: () => void;
  updater: UpdaterController;
}

export function ConfigScreen({ app, onClose, onOpenThemes, updater }: ConfigScreenProps) {
  const settings = app.store.data.settings;
  const isNiagara = settings.themeId === 'niagara';
  const isUtility = settings.themeId === 'utility';
  const sectionTone = (fallback: string, alt = false) =>
    isNiagara
      ? alt
        ? 'border-[#FB923C]/42 bg-[#FB923C]/16 text-[#FB923C]'
        : 'border-[#86EFAC]/42 bg-[#86EFAC]/16 text-[#86EFAC]'
      : isUtility
        ? alt
          ? 'border-[#EAB308] bg-[#242012] text-[#EAB308]'
          : 'border-[#84CC16] bg-[#252D20] text-[#84CC16]'
        : fallback;
  const [apiKey, setApiKey] = useState(settings.apiKey);
  const [textModel, setTextModel] = useState(settings.textModel);
  const [liveModel, setLiveModel] = useState(settings.liveModel);
  const [voiceName, setVoiceName] = useState(settings.voiceName);
  const [honorific, setHonorific] = useState(settings.honorific);
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [exportState, setExportState] = useState<'idle' | 'saving' | 'done' | 'error'>('idle');

  const handleExport = async () => {
    if (exportState === 'saving') return;
    setExportState('saving');
    try {
      await app.exportBackup();
      setExportState('done');
    } catch {
      setExportState('error');
    }
    window.setTimeout(() => setExportState('idle'), 2500);
  };

  const dirty = useMemo(
    () =>
      apiKey !== settings.apiKey ||
      textModel !== settings.textModel ||
      liveModel !== settings.liveModel ||
      voiceName !== settings.voiceName ||
      honorific !== settings.honorific,
    [apiKey, honorific, liveModel, settings, textModel, voiceName]
  );

  const commit = () => {
    app.saveSettings({ apiKey, textModel, liveModel, voiceName, honorific });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1600);
  };

  const testKey = async () => {
    const trimmed = apiKey.trim();
    if (!trimmed) return;
    setTesting(true);
    setTestResult(null);
    if (dirty) commit();
    const result = await app.testKey(trimmed, textModel.trim() || DEFAULT_TEXT_MODEL);
    setTestResult(result);
    setTesting(false);
  };

  const chatOptions = MODEL_PRESETS;
  const liveOptions = LIVE_PRESETS;
  const pendingUpdate = updater.update;

  const updateBadgeTone =
    updater.status === 'error'
      ? 'border-dark-error/40 bg-dark-error/15 text-dark-error'
      : updater.status === 'available'
        ? 'border-dark-primary/50 bg-dark-primary-container/20 text-dark-primary'
        : updater.status === 'current'
          ? 'border-success/40 bg-success/15 text-success'
          : updater.status === 'checking'
            ? 'border-dark-secondary/40 bg-dark-secondary/15 text-dark-secondary'
            : 'border-dark-outline-variant text-dark-on-surface-variant';

  const updateBadgeLabel =
    updater.status === 'checking'
      ? 'Checking'
      : updater.status === 'error'
        ? 'Error'
        : updater.status === 'available'
          ? 'Update'
          : updater.status === 'current'
            ? 'Current'
            : 'Unknown';

  return (
    <div
      className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[430px] flex-col gap-gutter-md"
      style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 3.5rem)' }}
    >
      <header
        className={
          isUtility
            ? 'sticky top-0 z-30 border-b border-[#333A31] bg-[#1E221D] px-4 py-3 safe-top'
            : 'sticky top-0 z-30 px-gutter-md pb-gutter-sm pt-gutter-md safe-top'
        }
      >
        <div
          className={
            isUtility
              ? 'flex items-center justify-between gap-3'
              : 'smoked-glass-panel flex items-center justify-between gap-gutter-sm rounded-lg px-gutter-md py-gutter-sm'
          }
        >
          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back to Home"
              className={
                isUtility
                  ? 'flex h-9 w-9 items-center justify-center border border-[#444D40] bg-[#2A3028] text-white'
                  : 'tray-glass-idle flex h-9 w-9 items-center justify-center rounded-full text-dark-on-surface-variant hover:text-dark-on-surface'
              }
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                arrow_back
              </span>
            </button>
            <div>
              <h1 className="font-headline text-headline-md tracking-tight text-dark-on-surface">
                Configuration
              </h1>
              {isUtility && (
                <span className="block font-mono text-[10px] text-[#A3B19B]">
                  THEME 02 · CLASSIC UTILITY
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={commit}
            disabled={!dirty}
            className={`border px-gutter-sm py-0.5 font-mono text-label-sm uppercase transition-colors ${
              isUtility ? 'rounded-[2px]' : 'rounded-full'
            } ${
              saved
                ? 'border-success/40 bg-success/20 text-success'
                : dirty
                  ? 'border-dark-primary/50 bg-dark-primary-container/20 text-dark-primary'
                  : isUtility
                    ? 'border-[#84CC16] bg-[#252D20] text-[#84CC16]'
                    : 'border-dark-outline-variant text-dark-on-surface-variant'
            }`}
          >
            {saved ? 'Saved' : dirty ? 'Save' : 'Local'}
          </button>
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-gutter-md px-gutter-md pt-gutter-sm">
        <Section
          squareBadge={isUtility}
          icon="key"
          tone={sectionTone('border-dark-primary/40 bg-dark-primary-container/20 text-dark-primary')}
          title="Gemini API Key"
          subtitle="Stored only on this device"
        >
          <label className={labelClass}>
            <span className="font-label text-label-lg text-dark-on-surface">API key</span>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
                placeholder="AIza…"
                autoComplete="off"
                spellCheck={false}
                className={`${fieldClass} w-full pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowKey((value) => !value)}
                aria-label={showKey ? 'Hide API key' : 'Show API key'}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-dark-on-surface-variant"
              >
                <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                  {showKey ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </label>

          <p className="font-body text-body-sm text-dark-on-surface-variant">
            Create a key in Google AI Studio. It is saved in this app's storage and used to call Gemini
            directly from the phone.
          </p>

          <button
            type="button"
            onClick={() => void testKey()}
            disabled={testing || !apiKey.trim()}
            className="glass-btn flex w-full items-center justify-center gap-gutter-sm rounded-sm py-2.5 font-label text-label-lg font-semibold text-dark-primary disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              network_check
            </span>
            {testing ? 'Testing…' : 'Test key'}
          </button>

          {testResult && (
            <p
              className={`rounded-sm border p-gutter-sm font-body text-body-sm ${
                testResult.ok
                  ? 'border-success/40 bg-success/10 text-success'
                  : 'border-dark-error/40 bg-dark-error-container/20 text-dark-error'
              }`}
            >
              {testResult.message}
            </p>
          )}
        </Section>

        <Section
          squareBadge={isUtility}
          icon="memory"
          tone={sectionTone('border-dark-tertiary/40 bg-dark-tertiary/20 text-dark-tertiary', true)}
          title="Models"
          subtitle="Text and realtime voice"
        >
          <label className={labelClass}>
            <span className="font-label text-label-lg text-dark-on-surface">Chat model</span>
            <div className="relative">
              <select
                value={textModel}
                onChange={(event) => setTextModel(event.target.value)}
                className="recessed-glass-input w-full appearance-none rounded-sm py-gutter-sm pl-gutter-md pr-10 font-body text-body-sm text-dark-on-surface focus:border-dark-primary focus:outline-none"
              >
                {chatOptions.map((preset) => (
                  <option key={preset.value} value={preset.value} className="bg-dark-surface-container">
                    {preset.label}
                  </option>
                ))}
              </select>
              <span
                className="material-symbols-outlined pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[18px] text-dark-on-surface-variant"
                aria-hidden="true"
              >
                expand_more
              </span>
            </div>
          </label>

          <label className={labelClass}>
            <span className="font-label text-label-lg text-dark-on-surface">Live voice model</span>
            <div className="relative">
              <select
                value={liveModel}
                onChange={(event) => setLiveModel(event.target.value)}
                className="recessed-glass-input w-full appearance-none rounded-sm py-gutter-sm pl-gutter-md pr-10 font-body text-body-sm text-dark-on-surface focus:border-dark-primary focus:outline-none"
              >
                {liveOptions.map((preset) => (
                  <option key={preset.value} value={preset.value} className="bg-dark-surface-container">
                    {preset.label}
                  </option>
                ))}
              </select>
              <span
                className="material-symbols-outlined pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[18px] text-dark-on-surface-variant"
                aria-hidden="true"
              >
                expand_more
              </span>
            </div>
          </label>
        </Section>

        <Section
          squareBadge={isUtility}
          icon="graphic_eq"
          tone={sectionTone('border-dark-secondary/40 bg-dark-secondary/20 text-dark-secondary')}
          title="Voice & Persona"
          subtitle="How ATOM sounds and speaks to you"
        >
          <label className={labelClass}>
            <span className="font-label text-label-lg text-dark-on-surface">Voice</span>
            <div className="relative">
              <select
                value={voiceName}
                onChange={(event) => setVoiceName(event.target.value)}
                className="recessed-glass-input w-full appearance-none rounded-sm py-gutter-sm pl-gutter-md pr-10 font-body text-body-sm text-dark-on-surface focus:border-dark-primary focus:outline-none"
              >
                {[...new Set([voiceName, ...VOICES, DEFAULT_VOICE])].filter(Boolean).map((voice) => (
                  <option key={voice} value={voice} className="bg-dark-surface-container">
                    {voice}
                  </option>
                ))}
              </select>
              <span
                className="material-symbols-outlined pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[18px] text-dark-on-surface-variant"
                aria-hidden="true"
              >
                expand_more
              </span>
            </div>
          </label>

          <label className={labelClass}>
            <span className="font-label text-label-lg text-dark-on-surface">Preferred honorific</span>
            <input
              type="text"
              value={honorific}
              maxLength={24}
              onChange={(event) => setHonorific(event.target.value)}
              placeholder="Sir"
              className={fieldClass}
            />
          </label>
        </Section>

        <Section
          squareBadge={isUtility}
          icon="eco"
          tone={sectionTone('border-dark-primary/40 bg-dark-primary-container/20 text-dark-primary', true)}
          title="Appearance & Battery"
          subtitle="Ambient effects & theme"
        >
          <button
            type="button"
            onClick={onOpenThemes}
            className="smoked-glass-subcard flex w-full items-center justify-between gap-gutter-sm rounded-sm p-gutter-md text-left transition-colors hover:border-dark-primary/50"
          >
            <div className="min-w-0">
              <span className="block font-title text-title-sm text-dark-on-surface">
                Theme
              </span>
              <span className="block truncate font-mono text-mono-xs text-dark-on-surface-variant">
                {getTheme(settings.themeId).code} · {getTheme(settings.themeId).name}
              </span>
            </div>
            <span
              className="material-symbols-outlined shrink-0 text-title-sm text-dark-on-surface-variant"
              aria-hidden="true"
            >
              chevron_right
            </span>
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={settings.fireflies}
            onClick={() => app.saveSettings({ fireflies: !settings.fireflies })}
            className="smoked-glass-subcard flex w-full items-center justify-between gap-gutter-sm rounded-sm p-gutter-md text-left"
          >
            <span className="min-w-0">
              <span className="block font-title text-title-sm text-dark-on-surface">
                Fireflies
              </span>
              <span className="block font-mono text-mono-xs text-dark-on-surface-variant">
                Ambient particles · off saves battery
              </span>
            </span>
            <span
              aria-hidden="true"
              className={`relative h-6 w-11 shrink-0 transition-colors ${
                isUtility
                  ? `rounded-[2px] border ${
                      settings.fireflies ? 'border-[#84CC16] bg-[#65A30D]' : 'border-[#333A31] bg-[#0D0F0C]'
                    }`
                  : `rounded-full ${
                      settings.fireflies ? 'bg-dark-primary-container' : 'bg-dark-surface-container-highest'
                    }`
              }`}
            >
              <span
                className={`absolute top-0.5 transition-transform ${
                  isUtility
                    ? `h-4 w-4 rounded-[1px] ${
                        settings.fireflies ? 'translate-x-5 bg-[#0A0E08]' : 'translate-x-0.5 bg-[#E5E9E3]'
                      }`
                    : `h-5 w-5 rounded-full bg-white ${
                        settings.fireflies ? 'translate-x-5' : 'translate-x-0.5'
                      }`
                }`}
              />
            </span>
          </button>
        </Section>

        <Section
          squareBadge={isUtility}
          icon="system_update"
          tone={sectionTone('border-dark-secondary/40 bg-dark-secondary/20 text-dark-secondary')}
          title="App & Updates"
          subtitle="Version and release channel"
        >
          <div className="smoked-glass-subcard flex items-center justify-between gap-gutter-sm rounded-sm px-gutter-md py-gutter-sm">
            <div className="min-w-0">
              <span className="block font-title text-title-sm text-dark-on-surface">ATOM Mobile</span>
              <span className="block font-mono text-mono-xs text-dark-on-surface-variant">
                {updater.installed ? `v${updater.installed.version}` : 'Loading…'}
              </span>
            </div>
            <span
              className={`shrink-0 rounded-full border px-gutter-sm py-0.5 font-mono text-label-sm uppercase ${updateBadgeTone}`}
            >
              {updateBadgeLabel}
            </span>
          </div>

          {pendingUpdate && (
            <div className="smoked-glass-subcard flex flex-col gap-gutter-sm rounded-sm p-gutter-md">
              <div className="min-w-0">
                <span className="block truncate font-title text-title-sm text-dark-on-surface">
                  {pendingUpdate.name || `Release v${pendingUpdate.version}`}
                </span>
                <span className="block font-mono text-mono-xs text-dark-primary">
                  v{pendingUpdate.version}
                  {formatReleaseDate(pendingUpdate.publishedAt)
                    ? ` · ${formatReleaseDate(pendingUpdate.publishedAt)}`
                    : ''}
                </span>
              </div>
              <div className="max-h-40 overflow-y-auto no-scrollbar whitespace-pre-wrap font-body text-body-sm text-dark-on-surface-variant">
                {pendingUpdate.notes || 'No release notes were provided.'}
              </div>
              <button
                type="button"
                onClick={() => updater.openDownload(pendingUpdate)}
                className="glass-btn flex w-full items-center justify-center gap-gutter-xs rounded-sm py-2.5 font-label text-label-sm font-semibold text-dark-primary"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {pendingUpdate.apkUrl ? 'download' : 'open_in_new'}
                </span>
                {pendingUpdate.apkUrl
                  ? `Download v${pendingUpdate.version} (.apk)`
                  : `View v${pendingUpdate.version} on GitHub`}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => void updater.checkNow()}
            disabled={updater.checking}
            className="glass-btn flex w-full items-center justify-center gap-gutter-sm rounded-sm py-2.5 font-label text-label-lg font-semibold text-dark-primary disabled:opacity-50"
          >
            <span
              className={`material-symbols-outlined text-title-sm ${updater.checking ? 'animate-spin' : ''}`}
              aria-hidden="true"
            >
              {updater.checking ? 'progress_activity' : 'refresh'}
            </span>
            {updater.checking ? 'Checking…' : 'Check for updates'}
          </button>
        </Section>

        <Section
          squareBadge={isUtility}
          icon="cloud_upload"
          title="Data & Backup"
          subtitle="Export or restore on-device data"
          tone={sectionTone('border-dark-primary/40 bg-dark-primary-container/20 text-dark-primary', true)}
        >
          <div className="smoked-glass-subcard flex items-center justify-between rounded-sm px-gutter-md py-gutter-sm font-mono text-mono-xs text-dark-on-surface-variant">
            <span>
              {app.store.data.checklist.length} tasks · {app.store.data.agenda.length} events · {app.store.data.notes.length} logs
            </span>
            <span>On-device JSON</span>
          </div>
          <div className="grid grid-cols-2 gap-gutter-sm">
            <button
              type="button"
              disabled={exportState === 'saving'}
              onClick={() => void handleExport()}
              className={`glass-btn flex items-center justify-center gap-gutter-xs rounded-sm py-2.5 font-label text-label-sm font-semibold transition-all duration-200 disabled:opacity-70 ${
                exportState === 'done'
                  ? 'border-dark-secondary/50 bg-dark-secondary/15 text-dark-secondary'
                  : exportState === 'error'
                    ? 'border-dark-error/50 bg-dark-error/15 text-dark-error'
                    : 'text-dark-primary'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[16px] ${
                  exportState === 'saving' ? 'animate-spin' : ''
                }`}
                aria-hidden="true"
              >
                {exportState === 'saving'
                  ? 'progress_activity'
                  : exportState === 'done'
                    ? 'check_circle'
                    : exportState === 'error'
                      ? 'error'
                      : 'upload'}
              </span>
              {exportState === 'saving'
                ? 'Backing up…'
                : exportState === 'done'
                  ? 'Saved!'
                  : exportState === 'error'
                    ? 'Failed'
                    : 'Export'}
            </button>
            <label className="glass-btn flex cursor-pointer items-center justify-center gap-gutter-xs rounded-sm py-2.5 font-label text-label-sm font-semibold text-dark-on-surface">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">download</span>
              Import
              <input
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void app.importBackup(file);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        </Section>

        <p className="text-center font-body text-body-sm text-dark-on-surface-variant">
          ATOM runs on your phone. Data, key and settings never leave this device except in calls to
          Google's Gemini API and an optional update check against GitHub.
        </p>

        <p className="text-center font-mono text-mono-xs text-dark-on-surface-variant">
          {`ATOM Mobile${updater.installed ? ` · v${updater.installed.version}` : ''} · standalone`}
        </p>
      </main>
    </div>
  );
}
