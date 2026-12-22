import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Capacitor } from '@capacitor/core';
import type { AtomApp } from '../hooks/useAtomApp';
import type { UpdaterController } from '../hooks/useUpdater';
import {
  ASSISTANT_LANGUAGES,
  DEFAULT_LIVE_MODEL,
  DEFAULT_TEXT_MODEL,
  DEFAULT_VOICE,
  REMINDER_MINUTE_OPTIONS
} from '../lib/data';
import {
  isExactAlarmGranted,
  openExactAlarmSettings,
  syncAgendaReminders
} from '../lib/notifications';
import type { AssistantLanguage } from '../lib/types';
import { getTheme } from '../lib/themes';
import { formatReleaseDate } from '../lib/updater';
import { ReleaseNotes } from './ReleaseNotes';

const VOICES = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Aoede', 'Leda', 'Orus', 'Zephyr'];

const LANGUAGE_LABELS: Record<AssistantLanguage, string> = {
  English: 'English',
  Hindi: 'हिन्दी',
  Telugu: 'తెలుగు',
  Kannada: 'ಕನ್ನಡ'
};

const MODEL_PRESETS = [
  { value: DEFAULT_TEXT_MODEL, label: 'Fast · 3.5 Flash Lite' },
  { value: 'gemini-3.5-flash', label: 'Balanced · 3.5 Flash' },
  { value: 'gemini-3.1-pro', label: 'Pro · 3.1 Pro' }
];

const LIVE_PRESETS = [
  { value: DEFAULT_LIVE_MODEL, label: 'Default · 3.8 Live' },
  { value: 'gemini-4-live', label: 'Gemini 4 Live' }
];

const NOTHING_CARD =
  'flex flex-col gap-3.5 rounded-[20px] border border-dashed border-white/[0.18] bg-[#151518] p-4';
const NOTHING_SUB = 'rounded-[14px] border border-white/[0.18] bg-[#0E0E11]';
const NOTHING_FIELD =
  'w-full rounded-[14px] border border-white/[0.18] bg-[#0E0E11] px-3.5 py-2.5 text-[13px] text-[#F4F4F0] placeholder:text-[#71717A] focus:border-[#D71921] focus:outline-none';
const NOTHING_BTN =
  'flex w-full items-center justify-center gap-2 rounded-[14px] border border-white/[0.18] bg-[#0E0E11] px-4 py-2.5 text-[13px] font-semibold text-[#F4F4F0] transition-transform active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100';

const COCKPIT_CARD =
  'flex flex-col gap-3.5 rounded-lg border border-[#F59E0B]/[0.26] bg-[#121816] p-4';
const COCKPIT_SUB = 'rounded-md border border-[#F59E0B]/[0.26] bg-[#0D1210]';
const COCKPIT_INPUT =
  'w-full rounded-md border border-[#F59E0B]/[0.26] bg-[#0D1210] px-3.5 py-2.5 text-[13px] text-[#ECFDF5] placeholder:text-[#4B5563] focus:border-[#F59E0B] focus:outline-none';
const COCKPIT_BTN =
  'flex w-full items-center justify-center gap-2 rounded-md border border-[#F59E0B]/[0.26] bg-[#0D1210] px-4 py-2.5 text-[13px] font-semibold text-[#ECFDF5] transition-transform active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100';

const CYBER_CARD =
  'cyber-chamfer flex flex-col gap-3.5 border border-[#FF1E56]/40 bg-[#120911] p-4';
const CYBER_INPUT =
  'w-full rounded-none border border-[#FF1E56]/40 bg-[#09060A] px-3.5 py-2.5 font-mono text-[13px] text-white placeholder:text-[#7F3D57] focus:border-[#FFAC41] focus:outline-none';
const CYBER_SELECT = `appearance-none ${CYBER_INPUT} pr-10`;
const CYBER_BTN =
  'flex w-full items-center justify-center gap-2 rounded-none border border-[#FF1E56]/60 bg-[#160B14] px-4 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider text-white transition-colors hover:border-[#FF1E56] disabled:opacity-50';

const BOT_CARD =
  'flex flex-col gap-3.5 rounded-[20px] border border-[#CFD8CA] bg-white p-4 shadow-[0_4px_16px_rgba(31,42,34,0.05)]';
const BOT_SUB = 'rounded-[14px] border border-[#CFD8CA] bg-[#E8ECE1]';
const BOT_INPUT =
  'w-full rounded-[14px] border border-[#CFD8CA] bg-[#E8ECE1] px-3.5 py-2.5 text-[13px] text-[#1F2A22] placeholder:text-[#7A8A7D] focus:border-[#4A6B53] focus:outline-none';
const BOT_BTN =
  'flex w-full items-center justify-center gap-2 rounded-[14px] border border-[#CFD8CA] bg-[#E8ECE1] px-4 py-2.5 text-[13px] font-semibold text-[#1F2A22] transition-transform active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100';

const SWISS_BTN =
  'flex w-full items-center justify-center gap-2 border border-[#111111] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#111111] transition-transform active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100';

const KYOTO_CARD =
  'flex flex-col gap-3.5 rounded-[16px] border border-[#84A96C]/[0.22] bg-[#1C201A] p-4';
const KYOTO_SUB = 'rounded-[12px] border border-[#84A96C]/[0.22] bg-[#161915]';
const KYOTO_FIELD =
  'w-full rounded-[12px] border border-[#84A96C]/[0.22] bg-[#161915] px-3.5 py-2.5 text-[13px] text-[#ECEBE4] placeholder:text-[#6E736B] focus:border-[#84A96C] focus:outline-none';
const KYOTO_SELECT = `appearance-none ${KYOTO_FIELD} pr-10`;
const KYOTO_BTN =
  'flex w-full items-center justify-center gap-2 rounded-[12px] border border-[#84A96C]/[0.22] bg-[#161915] px-4 py-2.5 text-[13px] font-semibold text-[#ECEBE4] transition-transform active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100';

const MATERIAL_BTN =
  'flex w-full items-center justify-center gap-2 rounded-[16px] border border-[#D0BCFF]/[0.18] bg-[#2B2930] px-4 py-2.5 font-label text-[13px] font-semibold text-[#E6E0E9] transition-transform active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100';

function Section({
  icon,
  tone,
  title,
  subtitle,
  minimal = false,
  squareBadge = false,
  nothing = false,
  cockpit = false,
  synth = false,
  synthAlt = false,
  botanical = false,
  botanicalAlt = false,
  cyberpunk = false,
  swiss = false,
  kyoto = false,
  material = false,
  children
}: {
  icon: string;
  tone: string;
  title: string;
  subtitle: string;
  minimal?: boolean;
  squareBadge?: boolean;
  nothing?: boolean;
  cockpit?: boolean;
  synth?: boolean;
  synthAlt?: boolean;
  botanical?: boolean;
  botanicalAlt?: boolean;
  cyberpunk?: boolean;
  swiss?: boolean;
  kyoto?: boolean;
  material?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      className={
        kyoto
          ? KYOTO_CARD
          : cyberpunk
          ? CYBER_CARD
          : botanical
          ? BOT_CARD
          : synth
          ? 'synth-config-card flex flex-col gap-[14px] p-4'
          : cockpit
          ? COCKPIT_CARD
          : nothing
            ? NOTHING_CARD
            : swiss
              ? 'flex flex-col gap-3.5 border-[1.5px] border-[#111111] bg-[#F4F4F5] p-4 shadow-none'
              : material
                ? 'flex flex-col gap-3.5 rounded-[24px] border border-[#D0BCFF]/[0.18] bg-[#211F26] p-4 shadow-none'
              : minimal
                ? 'flex flex-col gap-gutter-md border-b border-dark-outline-variant/50 pb-gutter-lg'
                : 'smoked-glass-panel flex flex-col gap-gutter-md rounded-lg p-gutter-md'
      }
    >
      <div
        className={
          kyoto
            ? 'flex items-center gap-3 border-b border-[#84A96C]/[0.22] pb-3'
            : cyberpunk
            ? 'flex items-center gap-3 border-b border-[#FF1E56]/30 pb-3'
            : botanical
            ? 'flex items-center gap-3 border-b border-[#CFD8CA] pb-3'
            : synth
            ? 'flex items-center gap-3 border-b border-[#C9C6BE] pb-3'
            : cockpit
            ? 'flex items-center gap-3 border-b border-[#F59E0B]/[0.26] pb-3'
            : nothing
              ? 'flex items-center gap-3 border-b border-white/[0.18] pb-3'
              : swiss
                ? 'flex items-center gap-3 border-b border-[#111111] pb-3'
                : material
                  ? 'flex items-center gap-3 border-b border-[#D0BCFF]/[0.18] pb-3'
                : `flex items-center gap-gutter-sm ${
                    minimal ? '' : 'border-b border-dark-outline-variant/60 pb-gutter-sm'
                  }`
        }
      >
        <div
          className={`flex h-9 w-9 items-center justify-center border ${
            kyoto
              ? `shrink-0 rounded-full ${
                  botanicalAlt
                    ? 'border-[#D96B43]/[0.42] bg-[#D96B43]/[0.16] text-[#D96B43]'
                    : 'border-[#84A96C]/[0.42] bg-[#84A96C]/[0.16] text-[#84A96C]'
                }`
              : botanical
              ? `shrink-0 rounded-full ${
                  botanicalAlt
                    ? 'border-[#C26D4A]/[0.42] bg-[#C26D4A]/[0.16] text-[#C26D4A]'
                    : 'border-[#4A6B53]/[0.42] bg-[#4A6B53]/[0.16] text-[#4A6B53]'
                }`
              : synth
              ? `shrink-0 rounded-full ${synthAlt ? 'synth-icon-badge-2' : 'synth-icon-badge'}`
              : cockpit || nothing || (!squareBadge && !cyberpunk)
                ? 'rounded-full'
                : 'rounded-[2px]'
          } ${synth || botanical || kyoto ? '' : tone}`}
        >
          <span
            className={`material-symbols-outlined ${
              synth || cockpit || botanical || cyberpunk || swiss || kyoto || material ? 'text-[18px]' : 'text-title-sm'
            }`}
            aria-hidden="true"
          >
            {icon}
          </span>
        </div>
        <div className="min-w-0">
          <h2
            className={
              kyoto
                ? 'font-headline text-[15px] font-semibold leading-tight text-[#ECEBE4]'
                : botanical
                ? 'font-headline text-[15px] font-semibold leading-tight text-[#1F2A22]'
                : synth
                ? 'font-mono text-[15px] font-semibold leading-tight text-[#18181B]'
                : cockpit
                ? 'font-headline text-[15px] font-semibold leading-tight text-[#ECFDF5]'
                : nothing
                  ? 'font-headline text-[15px] font-semibold leading-tight text-[#F4F4F0]'
                  : cyberpunk
                    ? 'font-headline text-[15px] font-bold uppercase leading-tight tracking-wider text-[#FFAC41]'
                    : swiss
                      ? 'font-headline text-[15px] font-semibold leading-tight text-[#111111]'
                      : material
                        ? 'font-headline text-[15px] font-semibold leading-tight text-[#E6E0E9]'
                      : 'font-title text-title-sm text-dark-on-surface'
            }
          >
            {title}
          </h2>
          <span
            className={
              kyoto
                ? 'mt-0.5 block font-mono text-[11px] text-[#A3A89B]'
                : botanical
                ? 'mt-0.5 block font-mono text-[11px] text-[#526356]'
                : cyberpunk
                ? 'mt-0.5 block font-mono text-[11px] text-[#9D6B82]'
                : synth
                ? 'mt-0.5 block font-mono text-[11px] text-[#52525B]'
                : cockpit
                ? 'mt-0.5 block font-mono text-[11px] text-[#86EFAC]'
                : nothing
                  ? 'mt-0.5 block font-mono text-[11px] text-[#8E8E93]'
                  : swiss
                    ? 'mt-0.5 block font-mono text-[11px] text-[#52525B]'
                    : material
                      ? 'mt-0.5 block font-mono text-[11px] text-[#CAC4D0]'
                    : 'font-mono text-mono-xs text-dark-on-surface-variant'
            }
          >
            {subtitle}
          </span>
        </div>
      </div>
      {children}
    </section>
  );
}

const fieldClassDefault =
  'recessed-glass-input rounded-sm px-gutter-md py-gutter-sm font-body text-body-sm text-dark-on-surface focus:border-dark-primary focus:outline-none';

const labelClass = 'flex flex-col gap-gutter-xs';

interface ConfigScreenProps {
  app: AtomApp;
  onClose: () => void;
  onOpenThemes: () => void;
  updater: UpdaterController;
  voiceMinimized?: boolean;
}

export function ConfigScreen({ app, onClose, onOpenThemes, updater, voiceMinimized = false }: ConfigScreenProps) {
  const settings = app.store.data.settings;
  const isNiagara = settings.themeId === 'niagara';
  const isUtility = settings.themeId === 'utility';
  const isNothing = settings.themeId === 'nothing';
  const isEink = settings.themeId === 'eink';
  const isBrutalist = settings.themeId === 'brutalist';
  const isSpatial = settings.themeId === 'spatial';
  const isCyberpunk = settings.themeId === 'cyberpunk';
  const isEditorial = settings.themeId === 'editorial';
  const isCockpit = settings.themeId === 'cockpit';
  const isSynth = settings.themeId === 'synth';
  const isBotanical = settings.themeId === 'botanical';
  const isSwiss = settings.themeId === 'swiss';
  const isKyoto = settings.themeId === 'kyoto';
  const isMaterial = settings.themeId === 'material';
  const sectionTone = (fallback: string, alt = false) =>
    isMaterial
      ? alt
        ? 'border-[#F2B8B5]/[0.42] bg-[#F2B8B5]/[0.16] text-[#F2B8B5]'
        : 'border-[#D0BCFF]/[0.42] bg-[#D0BCFF]/[0.16] text-[#D0BCFF]'
      : isKyoto
      ? alt
        ? 'border-[#D96B43]/[0.42] bg-[#D96B43]/[0.16] text-[#D96B43]'
        : 'border-[#84A96C]/[0.42] bg-[#84A96C]/[0.16] text-[#84A96C]'
      : isCyberpunk
      ? alt
        ? 'border-[#FFAC41]/50 bg-[#FFAC41]/15 text-[#FFAC41]'
        : 'border-[#FF1E56]/50 bg-[#FF1E56]/15 text-[#FF1E56]'
      : isCockpit
      ? alt
        ? 'border-[#10B981]/[0.42] bg-[#10B981]/[0.16] text-[#10B981]'
        : 'border-[#F59E0B]/[0.42] bg-[#F59E0B]/[0.16] text-[#F59E0B]'
      : isNothing
      ? alt
        ? 'border-white/[0.42] bg-white/[0.16] text-white'
        : 'border-[#D71921]/[0.42] bg-[#D71921]/[0.16] text-[#D71921]'
      : isEink
        ? alt
          ? 'border-[#1C1917]/[0.42] bg-[#1C1917]/[0.16] text-[#1C1917]'
          : 'border-[#B45309]/[0.42] bg-[#B45309]/[0.16] text-[#B45309]'
        : isNiagara
        ? alt
          ? 'border-[#FB923C]/42 bg-[#FB923C]/16 text-[#FB923C]'
          : 'border-[#86EFAC]/42 bg-[#86EFAC]/16 text-[#86EFAC]'
        : isUtility
          ? alt
            ? 'border-[#EAB308] bg-[#242012] text-[#EAB308]'
            : 'border-[#84CC16] bg-[#252D20] text-[#84CC16]'
          : isSwiss
            ? alt
              ? 'border-[#111111]/[0.42] bg-[#111111]/[0.16] text-[#111111]'
              : 'border-[#DC2626]/[0.42] bg-[#DC2626]/[0.16] text-[#DC2626]'
            : fallback;
  const fieldClass = isKyoto
    ? KYOTO_FIELD
    : isCyberpunk
    ? CYBER_INPUT
    : isBotanical
    ? BOT_INPUT
    : isSynth
    ? 'synth-config-input w-full px-3.5 py-2.5 font-mono text-[13px]'
    : isCockpit
      ? COCKPIT_INPUT
      : isNothing
        ? `${NOTHING_FIELD} font-body`
        : isSwiss
          ? 'w-full border border-[#0A0A0A] bg-white px-3.5 py-2.5 text-[13px] text-[#111111] placeholder:text-[#737373] focus:border-[#DC2626] focus:outline-none'
          : isMaterial
            ? 'w-full rounded-[16px] border border-[#D0BCFF]/[0.18] bg-[#2B2930] px-3.5 py-2.5 font-body text-[13px] text-[#E6E0E9] placeholder:text-[#938F99] focus:border-[#D0BCFF] focus:outline-none'
            : fieldClassDefault;
  const selectClass = isKyoto
    ? KYOTO_SELECT
    : isCyberpunk
    ? CYBER_SELECT
    : isBotanical
    ? `appearance-none ${BOT_INPUT}`
    : isSynth
    ? 'synth-config-input w-full appearance-none px-3.5 py-2.5 pr-10 font-mono text-[13px]'
    : isCockpit
      ? `appearance-none ${COCKPIT_INPUT} pr-10`
      : isNothing
        ? `appearance-none ${NOTHING_FIELD} pr-10 font-body`
        : isSwiss
          ? 'w-full appearance-none border border-[#0A0A0A] bg-white px-3.5 py-2.5 pr-10 text-[13px] text-[#111111] focus:border-[#DC2626] focus:outline-none'
          : isMaterial
            ? 'w-full appearance-none rounded-[16px] border border-[#D0BCFF]/[0.18] bg-[#2B2930] py-2.5 pl-3.5 pr-10 font-body text-[13px] text-[#E6E0E9] focus:border-[#D0BCFF] focus:outline-none'
            : 'recessed-glass-input w-full appearance-none rounded-sm py-gutter-sm pl-gutter-md pr-10 font-body text-body-sm text-dark-on-surface focus:border-dark-primary focus:outline-none';
  const labelClassSynth = 'flex flex-col gap-1.5';
  const labelTextClass = isKyoto
    ? 'text-[13px] font-medium text-[#ECEBE4]'
    : isCyberpunk
    ? 'text-[13px] font-medium text-[#FCE7F3]'
    : isBotanical
    ? 'text-[13px] font-medium text-[#1F2A22]'
    : isSynth
    ? 'font-mono text-[13px] font-medium text-[#18181B]'
    : isCockpit
      ? 'text-[13px] font-medium text-[#ECFDF5]'
      : isNothing
        ? 'font-body text-[13px] font-medium text-[#F4F4F0]'
        : isSwiss
          ? 'text-[13px] font-medium text-[#111111]'
          : 'font-label text-label-lg text-dark-on-surface';
  const testResultClass = isKyoto
    ? 'rounded-[12px] border p-3 font-body text-[12px]'
    : isCyberpunk
    ? 'rounded-none border p-3 font-mono text-[11px]'
    : isBotanical
    ? 'rounded-[14px] border p-3 font-body text-[12px]'
    : isSynth
    ? 'rounded-[10px] border p-3 font-mono text-[12px]'
    : isCockpit
      ? 'rounded-md border p-3 font-body text-[12px]'
      : isNothing
        ? 'rounded-[14px] border p-3 font-body text-[12px]'
        : isSwiss
          ? 'border p-3 font-body text-[12px]'
          : isMaterial
            ? 'rounded-[16px] border p-3 font-body text-[12px]'
            : 'rounded-sm border p-gutter-sm font-body text-body-sm';
  const [apiKey, setApiKey] = useState(settings.apiKey);
  const [textModel, setTextModel] = useState(settings.textModel);
  const [liveModel, setLiveModel] = useState(settings.liveModel);
  const [voiceName, setVoiceName] = useState(settings.voiceName);
  const [honorific, setHonorific] = useState(settings.honorific);
  const [language, setLanguage] = useState<AssistantLanguage>(settings.language);
  const [reminderMinutes, setReminderMinutes] = useState<number>(settings.reminderMinutes);
  const [exactAlarm, setExactAlarm] = useState<boolean>(true);
  const isNative = Capacitor.isNativePlatform();

  useEffect(() => {
    if (!isNative) return;
    const refresh = () => {
      void isExactAlarmGranted().then((granted) => {
        setExactAlarm(granted);
        if (granted) {
          void syncAgendaReminders(app.store.data.agenda, settings.reminderMinutes);
        }
      });
    };
    refresh();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [isNative, app.store.data.agenda, settings.reminderMinutes]);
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
      honorific !== settings.honorific ||
      language !== settings.language ||
      reminderMinutes !== settings.reminderMinutes,
    [apiKey, honorific, language, liveModel, reminderMinutes, settings, textModel, voiceName]
  );

  const commit = () => {
    app.saveSettings({
      apiKey,
      textModel,
      liveModel,
      voiceName,
      honorific,
      language,
      reminderMinutes
    });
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

  const updateBadgeTone = isKyoto
    ? updater.status === 'error'
      ? 'border-[#D96B43] bg-transparent text-[#D96B43]'
      : updater.status === 'available'
        ? 'border-[#84A96C] bg-[#84A96C]/15 text-[#84A96C]'
        : updater.status === 'checking'
          ? 'border-[#84A96C]/60 bg-transparent text-[#84A96C]'
          : updater.status === 'current' || updater.status === 'idle'
            ? 'border-[#84A96C] bg-transparent text-[#84A96C]'
            : 'border-[#84A96C]/[0.22] bg-transparent text-[#A3A89B]'
    : isSwiss
    ? 'border-[#DC2626] bg-transparent text-[#DC2626]'
    : isSynth
    ? updater.status === 'error'
      ? 'border-[#DC2626] bg-transparent text-[#DC2626]'
      : 'border-[#FF5500] bg-transparent text-[#FF5500]'
    : isCockpit
    ? updater.status === 'error'
      ? 'border-[#EF4444]/50 bg-transparent text-[#EF4444]'
      : 'border-[#F59E0B] bg-transparent text-[#F59E0B]'
    : isEditorial
    ? updater.status === 'error'
      ? 'border-dark-error/50 bg-transparent text-dark-error'
      : 'border-[#E5A93C] bg-transparent text-[#E5A93C]'
    : isEink
    ? updater.status === 'error'
      ? 'border-dark-error bg-dark-error/10 text-dark-error'
      : updater.status === 'available'
        ? 'border-[#B45309] bg-[#B45309]/15 text-[#B45309]'
        : updater.status === 'current' || updater.status === 'checking'
          ? 'border-[#B45309] bg-transparent text-[#B45309]'
          : 'border-[#1C1917] bg-transparent text-[#57534E]'
    : updater.status === 'error'
      ? 'border-dark-error/40 bg-dark-error/15 text-dark-error'
      : updater.status === 'available'
        ? 'border-dark-primary/50 bg-dark-primary-container/20 text-dark-primary'
        : updater.status === 'current'
          ? isBrutalist
            ? 'border-[#DC2626]/50 bg-[#DC2626]/10 !text-[#DC2626]'
            : 'border-success/40 bg-success/15 text-success'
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

  const nothingStatus =
    updater.status === 'checking'
      ? 'Checking for updates…'
      : updater.status === 'error'
        ? 'Update check failed'
        : updater.status === 'available'
          ? `v${updater.update?.version ?? ''} available`
          : updater.status === 'current'
            ? 'Up to date'
            : 'Not checked yet';

  const editorialStatus =
    updater.status === 'checking'
      ? 'Checking for updates…'
      : updater.status === 'error'
        ? 'Update check failed'
        : updater.status === 'available'
          ? `v${updater.update?.version ?? ''} available`
          : 'Up to date';

  const cyberpunkStatus =
    updater.status === 'checking'
      ? 'CHECKING_FOR_UPDATES...'
      : updater.status === 'error'
        ? 'UPDATE_CHECK_FAILED'
        : updater.status === 'available'
          ? `V${updater.update?.version ?? ''}_AVAILABLE`
          : 'UP_TO_DATE';

  return (
    <div
      className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[430px] flex-col"
      style={{
        paddingBottom: isKyoto
          ? 'calc(env(safe-area-inset-bottom, 0px) + 2rem)'
          : 'calc(env(safe-area-inset-bottom, 0px) + 3.5rem)'
      }}
    >
      <header
        className={
          isKyoto || isBotanical || isSwiss
            ? `sticky top-0 z-30 px-4 pb-2 ${voiceMinimized ? 'pt-1' : 'pt-4 safe-top'}`
            : isSynth
            ? `sticky top-0 z-30 px-4 pb-2 ${voiceMinimized ? 'pt-1' : 'pt-4 safe-top'}`
            : isCockpit
            ? `sticky top-0 z-30 px-gutter-md pb-2 ${voiceMinimized ? 'pt-1' : 'pt-gutter-md safe-top'}`
            : isNothing
            ? `sticky top-0 z-30 px-4 pb-2 ${voiceMinimized ? 'pt-1' : 'pt-3 safe-top'}`
            : isUtility
              ? `sticky top-0 z-30 border-b border-[#333A31] bg-[#1E221D] px-4 ${
                  voiceMinimized ? 'pb-3 pt-1' : 'py-3 safe-top'
                }`
              : `sticky top-0 z-30 px-gutter-md pb-gutter-sm ${
                  voiceMinimized ? 'pt-1' : 'pt-gutter-md safe-top'
                }`
        }
        style={
          voiceMinimized
            ? { top: 'calc(env(safe-area-inset-top, 0px) + 66px)' }
            : undefined
        }
      >
        <div
          className={
            isKyoto
              ? 'flex items-center justify-between gap-3 rounded-[16px] border border-[#84A96C]/[0.22] bg-[#1C201A] px-3.5 py-2.5'
              : isCyberpunk
              ? 'cyber-chamfer flex items-center justify-between gap-3 border border-[#FF1E56]/50 bg-[#160B14] px-gutter-md py-2.5'
              : isBotanical
              ? 'flex items-center justify-between gap-3 rounded-[20px] border border-[#CFD8CA] bg-white px-3.5 py-2.5 shadow-[0_4px_16px_rgba(31,42,34,0.05)]'
              : isSynth
              ? 'synth-config-card flex items-center justify-between gap-3 px-3.5 py-2.5'
              : isSwiss
              ? 'flex items-center justify-between gap-3 border-[1.5px] border-[#111111] bg-[#F4F4F5] px-3.5 py-2.5'
              : isCockpit
              ? 'flex items-center justify-between gap-3 rounded-lg border border-[#F59E0B]/[0.26] bg-[#121816] px-3.5 py-2.5'
              : isNothing
              ? 'flex items-center justify-between gap-3 rounded-[20px] border border-dashed border-white/[0.18] bg-[#151518] px-3.5 py-2.5'
              : isUtility
                ? 'flex items-center justify-between gap-3'
                : isMaterial
                  ? 'flex items-center justify-between gap-3 rounded-[24px] border border-[#D0BCFF]/[0.18] bg-[#211F26] px-3.5 py-2.5 shadow-none'
                  : 'smoked-glass-panel flex items-center justify-between gap-gutter-sm rounded-lg px-gutter-md py-gutter-sm'
          }
        >
          <div className={isKyoto ? 'flex items-center gap-3' : 'flex items-center gap-gutter-sm'}>
            <button
              type="button"
              onClick={onClose}
              aria-label="Back to Home"
              className={
                isKyoto
                  ? 'flex h-9 w-9 items-center justify-center rounded-full border border-[#84A96C]/[0.22] bg-[#161915] text-[#ECEBE4] transition-transform active:scale-95'
                  : isBotanical
                  ? 'flex h-9 w-9 items-center justify-center rounded-full border border-[#CFD8CA] bg-[#E8ECE1] text-[#1F2A22] transition-transform active:scale-95'
                  : isSynth
                  ? 'flex h-9 w-9 items-center justify-center rounded-full border border-[#C9C6BE] bg-[#DFDDD6] text-[#18181B] transition-transform active:scale-95'
                  : isCockpit
                  ? 'flex h-9 w-9 items-center justify-center rounded-full border border-[#F59E0B]/[0.26] bg-[#0D1210] text-[#ECFDF5] transition-colors hover:border-[#F59E0B]/60'
                  : isNothing
                  ? 'flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.18] bg-[#0E0E11] text-[#F4F4F0]'
                  : isUtility
                    ? 'flex h-9 w-9 items-center justify-center border border-[#444D40] bg-[#2A3028] text-white'
                    : isEditorial
                      ? 'flex h-9 w-9 items-center justify-center rounded-full border border-[rgba(229,169,60,0.20)] bg-[#191512] text-[#F5EFE6] transition-colors hover:border-[#E5A93C]'
                      : isCyberpunk
                        ? 'flex h-9 w-9 items-center justify-center rounded-none border border-[#FF1E56]/40 bg-[#24101E] text-[#FFAC41] transition-colors hover:border-[#FFAC41]'
                        : isSwiss
                          ? 'flex h-9 w-9 items-center justify-center rounded-full border border-[#111111] bg-white text-[#111111] transition-transform active:scale-95'
                        : isMaterial
                          ? 'flex h-9 w-9 items-center justify-center rounded-full border border-[#D0BCFF]/[0.18] bg-[#2B2930] text-[#E6E0E9] transition-colors hover:border-[#D0BCFF]/50'
                        : 'tray-glass-idle flex h-9 w-9 items-center justify-center rounded-full text-dark-on-surface-variant hover:text-dark-on-surface'
              }
            >
              <span
                className={`material-symbols-outlined ${
                  isEditorial || isCockpit || isSynth || isBotanical || isCyberpunk || isSwiss || isKyoto || isMaterial
                    ? 'text-[18px]'
                    : 'text-title-sm'
                }`}
                aria-hidden="true"
              >
                arrow_back
              </span>
            </button>
            <div>
              <h1
                className={
                  isKyoto
                    ? 'font-headline text-[19px] font-semibold tracking-tight text-[#ECEBE4]'
                    : isBotanical
                    ? 'font-headline text-[19px] font-semibold tracking-tight text-[#1F2A22]'
                    : isSynth
                    ? 'font-mono text-[19px] font-semibold tracking-tight text-[#18181B]'
                    : isCockpit
                    ? 'font-headline text-[19px] font-semibold tracking-tight text-[#ECFDF5]'
                    : isNothing
                    ? 'font-headline text-[19px] font-semibold tracking-tight text-[#F4F4F0]'
                    : isEditorial
                      ? 'font-headline text-[19px] font-semibold tracking-tight text-[#F5EFE6]'
                      : isSwiss
                        ? 'font-headline text-[19px] font-semibold tracking-tight text-[#111111]'
                        : isMaterial
                          ? 'font-headline text-[19px] font-semibold tracking-tight text-[#E6E0E9]'
                        : 'font-headline text-headline-md tracking-tight text-dark-on-surface'
                }
              >
                {isCyberpunk ? (
                  <span className="inline-flex items-center gap-2 font-headline text-[19px] font-bold uppercase tracking-widest text-white">
                    <span className="h-5 w-2 bg-[#FF1E56]" aria-hidden="true" />
                    CONFIG // 2077
                  </span>
                ) : (
                  'Configuration'
                )}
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
            className={
              isKyoto
                ? `rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase transition-colors ${
                    saved
                      ? 'border-[#84A96C] bg-[#84A96C] text-[#141613]'
                      : dirty
                        ? 'border-[#D96B43] bg-[#D96B43] text-[#141613]'
                        : 'border-[#84A96C] bg-transparent text-[#84A96C]'
                  }`
                : isCyberpunk
                ? `font-mono text-[11px] font-bold uppercase tracking-wider transition-colors ${
                    saved
                      ? 'text-[#10B981]'
                      : dirty
                        ? 'text-[#FF1E56]'
                        : 'text-[#FFAC41]'
                  }`
                : isBotanical
                ? `rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase transition-colors ${
                    saved
                      ? 'border-[#4A6B53] bg-[#4A6B53] text-white'
                      : dirty
                        ? 'border-[#C26D4A] bg-[#C26D4A] text-white'
                        : 'border-[#4A6B53] text-[#4A6B53]'
                  }`
                : isSynth
                ? `synth-config-badge font-mono text-[11px] font-medium uppercase transition-colors ${
                    saved
                      ? '!border-[#10B981] !text-[#10B981]'
                      : dirty
                        ? '!border-[#FF5500] !bg-[#FF5500] !text-white'
                        : ''
                  } !px-3.5 !py-1`
                : isCockpit
                ? `rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase transition-colors ${
                    saved
                      ? 'border-[#10B981] bg-[#10B981]/[0.16] text-[#10B981]'
                      : dirty
                        ? 'border-[#F59E0B] bg-[#F59E0B] text-[#0B0E0D]'
                        : 'border-[#F59E0B] bg-transparent text-[#F59E0B]'
                  }`
                : isNothing
                ? `rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase transition-colors ${
                    saved
                      ? 'border-[#22C55E] bg-[#22C55E]/[0.16] text-[#22C55E]'
                      : dirty
                        ? 'border-[#D71921] bg-[#D71921] text-white'
                        : 'border-[#D71921] text-[#D71921]'
                  }`
                : isEditorial
                  ? `rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase transition-colors ${
                      saved
                        ? 'border-[#84CC16] bg-[#84CC16]/15 text-[#84CC16]'
                        : dirty
                          ? 'border-[#E5A93C] bg-[#E5A93C] text-[#161311]'
                          : 'border-[#E5A93C] bg-transparent text-[#E5A93C]'
                    }`
                  : isSwiss
                  ? `rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase transition-colors ${
                      saved
                        ? 'border-[#111111] bg-[#111111] text-white'
                        : dirty
                          ? 'border-[#DC2626] bg-[#DC2626] text-white'
                          : 'border-[#DC2626] bg-transparent text-[#DC2626]'
                    }`
                  : isMaterial
                    ? `rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase transition-colors ${
                        saved
                          ? 'border-[#D0BCFF] bg-[#D0BCFF] text-[#381E72]'
                          : dirty
                            ? 'border-[#D0BCFF] bg-[#D0BCFF] text-[#381E72]'
                            : 'border-[#D0BCFF] bg-transparent text-[#D0BCFF]'
                      }`
                  : `border px-gutter-sm py-0.5 font-mono text-label-sm uppercase transition-colors ${
                      isUtility ? 'rounded-[2px]' : 'rounded-full'
                    } ${
                      saved
                        ? 'border-success/40 bg-success/20 text-success'
                        : dirty
                          ? 'border-dark-primary/50 bg-dark-primary-container/20 text-dark-primary'
                          : isUtility
                            ? 'border-[#84CC16] bg-[#252D20] text-[#84CC16]'
                            : isEink
                              ? 'border-[#B45309] text-[#B45309]'
                              : isBrutalist
                                ? 'border-[#DC2626]/50 bg-white !text-[#DC2626]'
                                : 'border-dark-outline-variant text-dark-on-surface-variant'
                    }`
            }
          >
            {isCyberpunk
              ? `[${saved ? 'SAVED' : dirty ? 'SAVE' : 'LOCAL'}]`
              : saved
                ? 'Saved'
                : dirty
                  ? 'Save'
                  : 'Local'}
          </button>
        </div>
      </header>

      <main
        className={`config-screen ${
          isNothing || isCockpit
            ? 'flex flex-1 flex-col gap-4 px-4 pt-2'
            : isKyoto || isSynth || isBotanical || isSwiss
              ? 'flex flex-1 flex-col gap-4 px-4 pt-2'
              : isUtility
                ? 'flex flex-1 flex-col gap-gutter-md px-gutter-md pt-gutter-md'
                : 'flex flex-1 flex-col gap-gutter-md px-gutter-md pt-gutter-sm'
        }`}
      >
        <Section
          squareBadge={isUtility}
          nothing={isNothing}
          cockpit={isCockpit}
          synth={isSynth}
          botanical={isBotanical}
          cyberpunk={isCyberpunk}
          swiss={isSwiss}
          kyoto={isKyoto}
          material={isMaterial}
          icon="key"
          tone={sectionTone('border-dark-primary/40 bg-dark-primary-container/20 text-dark-primary')}
          title="Gemini API Key"
          subtitle="Stored only on this device"
        >
          <label className={isKyoto || isBotanical || isSynth || isCyberpunk || isSwiss ? labelClassSynth : labelClass}>
            <span className={labelTextClass}>API key</span>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
                placeholder="AIza…"
                autoComplete="off"
                spellCheck={false}
                className={
                  isKyoto
                    ? `${fieldClass} pr-10 font-mono`
                    : isCyberpunk
                    ? `${CYBER_INPUT} pr-11`
                    : isBotanical
                    ? `${fieldClass} w-full pr-11 font-mono`
                    : isSynth
                    ? `${fieldClass} pr-11`
                    : isCockpit
                    ? `${COCKPIT_INPUT} pr-11 font-mono`
                    : isNothing
                      ? `${NOTHING_FIELD} pr-10 font-mono`
                      : isSwiss
                        ? `${fieldClass} pr-10 font-mono`
                        : isMaterial
                          ? `${fieldClass} w-full pr-10 font-mono`
                          : `${fieldClass} w-full pr-11`
                }
              />
              <button
                type="button"
                onClick={() => setShowKey((value) => !value)}
                aria-label={showKey ? 'Hide API key' : 'Show API key'}
                className={`absolute ${isMaterial ? 'right-3' : 'right-2'} top-1/2 -translate-y-1/2 ${
                  isKyoto
                    ? 'text-[#A3A89B] transition-colors hover:text-[#ECEBE4]'
                    : isCyberpunk
                    ? 'text-[#9D6B82] transition-colors hover:text-[#FFAC41]'
                    : isBotanical
                    ? 'text-[#526356]'
                    : isSynth
                    ? 'text-[#52525B]'
                    : isCockpit
                    ? 'text-[#86EFAC]'
                    : isNothing
                      ? 'text-[#8E8E93]'
                      : isSwiss
                        ? 'text-[#52525B]'
                      : 'text-dark-on-surface-variant'
                }`}
              >
                <span
                  className={`material-symbols-outlined ${
                    isKyoto || isSynth || isBotanical || isCyberpunk || isSwiss || isMaterial
                      ? 'text-[18px]'
                      : 'text-title-sm'
                  }`}
                  aria-hidden="true"
                >
                  {showKey ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </label>

          <p
            className={
              isKyoto
                ? 'text-[12px] leading-relaxed text-[#A3A89B]'
                : isCyberpunk
                ? 'text-[12px] leading-relaxed text-[#9D6B82]'
                : isBotanical
                ? 'text-[12px] leading-relaxed text-[#526356]'
                : isSynth
                ? 'font-mono text-[12px] leading-relaxed text-[#52525B]'
                : isCockpit
                ? 'text-[12px] leading-relaxed text-[#86EFAC]'
                : isNothing
                  ? 'text-[12px] leading-relaxed text-[#8E8E93]'
                  : isSwiss
                    ? 'text-[12px] leading-relaxed text-[#52525B]'
                    : isMaterial
                      ? 'text-[12px] leading-relaxed text-[#CAC4D0]'
                  : 'font-body text-body-sm text-dark-on-surface-variant'
            }
          >
            Create a key in Google AI Studio. It is saved in this app's storage and used to call Gemini
            directly from the phone.
          </p>

          <button
            type="button"
            onClick={() => void testKey()}
            disabled={testing || !apiKey.trim()}
            className={
              isKyoto
                ? KYOTO_BTN
                : isBotanical
                ? BOT_BTN
                : isSynth
                ? 'synth-config-btn flex w-full items-center justify-center gap-2 px-4 py-2.5 font-mono text-[13px] font-semibold text-[#18181B] disabled:opacity-50'
                : isCockpit
                ? COCKPIT_BTN
                : isNothing
                  ? NOTHING_BTN
                  : isCyberpunk
                    ? CYBER_BTN
                    : isSwiss
                    ? SWISS_BTN
                    : isMaterial
                      ? MATERIAL_BTN
                      : 'glass-btn flex w-full items-center justify-center gap-gutter-sm rounded-sm py-2.5 font-label text-label-lg font-semibold text-dark-primary disabled:opacity-50'
            }
          >
            <span
              className={`material-symbols-outlined ${
                isKyoto || isCockpit || isSynth || isBotanical || isCyberpunk || isSwiss || isMaterial ? 'text-[17px]' : 'text-title-sm'
              } ${
                isKyoto
                  ? 'text-[#84A96C]'
                  : isBotanical
                  ? 'text-[#4A6B53]'
                  : isSynth
                  ? 'text-[#FF5500]'
                  : isCockpit
                  ? 'text-[#F59E0B]'
                  : isNothing
                    ? 'text-[#D71921]'
                    : isEink
                      ? 'text-[#B45309]'
                      : isBrutalist
                        ? '!text-[#DC2626]'
                        : isEditorial
                          ? 'text-[#E5A93C]'
                          : isCyberpunk
                            ? '!text-[#FF1E56]'
                            : isSwiss
                              ? 'text-[#DC2626]'
                              : isMaterial
                                ? 'text-[#D0BCFF]'
                                : ''
              }`}
              aria-hidden="true"
            >
              wifi_tethering
            </span>
            {testing ? 'Testing…' : 'Test key'}
          </button>

          {testResult && (
            <p
              className={`${testResultClass} ${
                isCyberpunk
                  ? testResult.ok
                    ? 'border-[#10B981]/50 bg-[#10B981]/10 text-[#10B981]'
                    : 'border-[#FF1E56]/50 bg-[#FF1E56]/10 text-[#FF1E56]'
                  : isBotanical
                  ? testResult.ok
                    ? 'border-[#4A6B53]/50 bg-[#4A6B53]/10 text-[#4A6B53]'
                    : 'border-[#C26D4A]/50 bg-[#C26D4A]/10 text-[#C26D4A]'
                  : isSynth
                  ? testResult.ok
                    ? 'border-[#10B981]/50 bg-[#10B981]/10 text-[#047857]'
                    : 'border-[#DC2626]/50 bg-[#DC2626]/10 text-[#DC2626]'
                  : isCockpit
                  ? testResult.ok
                    ? 'border-[#10B981]/40 bg-[#10B981]/10 text-[#10B981]'
                    : 'border-[#EF4444]/40 bg-[#EF4444]/10 text-[#EF4444]'
                  : isKyoto
                  ? testResult.ok
                    ? 'border-[#84A96C]/50 bg-[#84A96C]/10 text-[#84A96C]'
                    : 'border-[#D96B43]/50 bg-[#D96B43]/10 text-[#D96B43]'
                  : testResult.ok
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
          nothing={isNothing}
          cockpit={isCockpit}
          synth={isSynth}
          botanical={isBotanical}
          cyberpunk={isCyberpunk}
          swiss={isSwiss}
          kyoto={isKyoto}
          material={isMaterial}
          botanicalAlt
          icon="memory"
          tone={sectionTone('border-dark-tertiary/40 bg-dark-tertiary/20 text-dark-tertiary', true)}
          title="Models"
          subtitle="Text and realtime voice"
        >
          <label className={isKyoto || isBotanical || isSynth || isCyberpunk || isSwiss ? labelClassSynth : labelClass}>
            <span className={labelTextClass}>Chat model</span>
            <div className="relative">
              <select
                value={textModel}
                onChange={(event) => setTextModel(event.target.value)}
                className={selectClass}
              >
                {chatOptions.map((preset) => (
                  <option
                    key={preset.value}
                    value={preset.value}
                    className={
                      isKyoto
                        ? 'bg-[#161915] text-[#ECEBE4]'
                        : isBotanical
                        ? 'bg-[#E8ECE1] text-[#1F2A22]'
                        : isSynth
                        ? 'bg-[#DFDDD6] text-[#18181B]'
                        : isCyberpunk
                          ? 'bg-[#09060A] text-white'
                        : isCockpit
                          ? 'bg-[#0D1210]'
                          : isSwiss
                            ? 'bg-white text-[#111111]'
                          : 'bg-dark-surface-container'
                    }
                  >
                    {preset.label}
                  </option>
                ))}
              </select>
              <span
                className={`material-symbols-outlined pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[18px] ${
                  isBotanical || isSwiss
                    ? 'hidden'
                    : isCyberpunk
                    ? 'text-[#9D6B82]'
                    : isSynth
                    ? 'text-[#52525B]'
                    : isCockpit
                    ? 'text-[#86EFAC]'
                    : isNothing
                      ? 'text-[#71717A]'
                      : isKyoto
                      ? 'text-[#A3A89B]'
                      : 'text-dark-on-surface-variant'
                }`}
                aria-hidden="true"
              >
                expand_more
              </span>
            </div>
          </label>

          <label className={isKyoto || isBotanical || isSynth || isCyberpunk || isSwiss ? labelClassSynth : labelClass}>
            <span className={labelTextClass}>Live voice model</span>
            <div className="relative">
              <select
                value={liveModel}
                onChange={(event) => setLiveModel(event.target.value)}
                className={selectClass}
              >
                {liveOptions.map((preset) => (
                  <option
                    key={preset.value}
                    value={preset.value}
                    className={
                      isKyoto
                        ? 'bg-[#161915] text-[#ECEBE4]'
                        : isBotanical
                        ? 'bg-[#E8ECE1] text-[#1F2A22]'
                        : isSynth
                        ? 'bg-[#DFDDD6] text-[#18181B]'
                        : isCyberpunk
                          ? 'bg-[#09060A] text-white'
                        : isCockpit
                          ? 'bg-[#0D1210]'
                          : isSwiss
                            ? 'bg-white text-[#111111]'
                          : 'bg-dark-surface-container'
                    }
                  >
                    {preset.label}
                  </option>
                ))}
              </select>
              <span
                className={`material-symbols-outlined pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[18px] ${
                  isBotanical || isSwiss
                    ? 'hidden'
                    : isCyberpunk
                    ? 'text-[#9D6B82]'
                    : isSynth
                    ? 'text-[#52525B]'
                    : isCockpit
                    ? 'text-[#86EFAC]'
                    : isNothing
                      ? 'text-[#71717A]'
                      : isKyoto
                      ? 'text-[#A3A89B]'
                      : 'text-dark-on-surface-variant'
                }`}
                aria-hidden="true"
              >
                expand_more
              </span>
            </div>
          </label>
        </Section>

        <Section
          squareBadge={isUtility}
          nothing={isNothing}
          cockpit={isCockpit}
          synth={isSynth}
          botanical={isBotanical}
          cyberpunk={isCyberpunk}
          swiss={isSwiss}
          kyoto={isKyoto}
          material={isMaterial}
          icon="graphic_eq"
          tone={sectionTone('border-dark-secondary/40 bg-dark-secondary/20 text-dark-secondary')}
          title="Voice & Persona"
          subtitle="How ATOM sounds and speaks to you"
        >
          <label className={isKyoto || isBotanical || isSynth || isCyberpunk || isSwiss ? labelClassSynth : labelClass}>
            <span className={labelTextClass}>Voice</span>
            <div className="relative">
              <select
                value={voiceName}
                onChange={(event) => setVoiceName(event.target.value)}
                className={selectClass}
              >
                {[...new Set([voiceName, ...VOICES, DEFAULT_VOICE])].filter(Boolean).map((voice) => (
                  <option
                    key={voice}
                    value={voice}
                    className={
                      isKyoto
                        ? 'bg-[#161915] text-[#ECEBE4]'
                        : isBotanical
                        ? 'bg-[#E8ECE1] text-[#1F2A22]'
                        : isSynth
                        ? 'bg-[#DFDDD6] text-[#18181B]'
                        : isCyberpunk
                          ? 'bg-[#09060A] text-white'
                        : isCockpit
                          ? 'bg-[#0D1210]'
                          : isSwiss
                            ? 'bg-white text-[#111111]'
                          : 'bg-dark-surface-container'
                    }
                  >
                    {voice}
                  </option>
                ))}
              </select>
              <span
                className={`material-symbols-outlined pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[18px] ${
                  isBotanical || isSwiss
                    ? 'hidden'
                    : isCyberpunk
                    ? 'text-[#9D6B82]'
                    : isSynth
                    ? 'text-[#52525B]'
                    : isCockpit
                    ? 'text-[#86EFAC]'
                    : isNothing
                      ? 'text-[#71717A]'
                      : isKyoto
                      ? 'text-[#A3A89B]'
                      : 'text-dark-on-surface-variant'
                }`}
                aria-hidden="true"
              >
                expand_more
              </span>
            </div>
          </label>

          <label className={isKyoto || isBotanical || isSynth || isCyberpunk || isSwiss ? labelClassSynth : labelClass}>
            <span className={labelTextClass}>Preferred honorific</span>
            <input
              type="text"
              value={honorific}
              maxLength={24}
              onChange={(event) => setHonorific(event.target.value)}
              placeholder="Sir"
              className={fieldClass}
            />
          </label>

          <label className={isKyoto || isBotanical || isSynth || isCyberpunk || isSwiss ? labelClassSynth : labelClass}>
            <span className={labelTextClass}>Language</span>
            <div className="relative">
              <select
                value={language}
                onChange={(event) => setLanguage(event.target.value as AssistantLanguage)}
                className={selectClass}
              >
                {ASSISTANT_LANGUAGES.map((lang) => (
                  <option
                    key={lang}
                    value={lang}
                    className={
                      isKyoto
                        ? 'bg-[#161915] text-[#ECEBE4]'
                        : isBotanical
                        ? 'bg-[#E8ECE1] text-[#1F2A22]'
                        : isSynth
                        ? 'bg-[#DFDDD6] text-[#18181B]'
                        : isCyberpunk
                          ? 'bg-[#09060A] text-white'
                        : isCockpit
                          ? 'bg-[#0D1210]'
                          : isSwiss
                            ? 'bg-white text-[#111111]'
                          : 'bg-dark-surface-container'
                    }
                  >
                    {LANGUAGE_LABELS[lang]}
                  </option>
                ))}
              </select>
              <span
                className={`material-symbols-outlined pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[18px] ${
                  isBotanical || isSwiss
                    ? 'hidden'
                    : isCyberpunk
                    ? 'text-[#9D6B82]'
                    : isSynth
                    ? 'text-[#52525B]'
                    : isCockpit
                    ? 'text-[#86EFAC]'
                    : isNothing
                      ? 'text-[#71717A]'
                      : isKyoto
                      ? 'text-[#A3A89B]'
                      : 'text-dark-on-surface-variant'
                }`}
                aria-hidden="true"
              >
                expand_more
              </span>
            </div>
          </label>

        </Section>

        <Section
          squareBadge={isUtility}
          nothing={isNothing}
          cockpit={isCockpit}
          synth={isSynth}
          botanical={isBotanical}
          cyberpunk={isCyberpunk}
          swiss={isSwiss}
          kyoto={isKyoto}
          material={isMaterial}
          botanicalAlt
          icon="notifications_active"
          tone={sectionTone('border-dark-tertiary/40 bg-dark-tertiary/20 text-dark-tertiary', true)}
          title="Agenda & Reminders"
          subtitle="Notification lead time and precision"
        >
          <label className={isKyoto || isBotanical || isSynth || isCyberpunk || isSwiss ? labelClassSynth : labelClass}>
            <span className={labelTextClass}>Agenda reminder</span>
            <div className="relative">
              <select
                value={reminderMinutes}
                onChange={(event) => setReminderMinutes(Number(event.target.value))}
                className={selectClass}
              >
                {REMINDER_MINUTE_OPTIONS.map((mins) => (
                  <option
                    key={mins}
                    value={mins}
                    className={
                      isKyoto
                        ? 'bg-[#161915] text-[#ECEBE4]'
                        : isBotanical
                        ? 'bg-[#E8ECE1] text-[#1F2A22]'
                        : isSynth
                        ? 'bg-[#DFDDD6] text-[#18181B]'
                        : isCyberpunk
                          ? 'bg-[#09060A] text-white'
                        : isCockpit
                          ? 'bg-[#0D1210]'
                          : isSwiss
                            ? 'bg-white text-[#111111]'
                          : 'bg-dark-surface-container'
                    }
                  >
                    {mins === 0 ? 'At start time' : `${mins} min before`}
                  </option>
                ))}
              </select>
              <span
                className={`material-symbols-outlined pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[18px] ${
                  isBotanical || isSwiss
                    ? 'hidden'
                    : isCyberpunk
                    ? 'text-[#9D6B82]'
                    : isSynth
                    ? 'text-[#52525B]'
                    : isCockpit
                    ? 'text-[#86EFAC]'
                    : isNothing
                      ? 'text-[#71717A]'
                      : isKyoto
                      ? 'text-[#A3A89B]'
                      : 'text-dark-on-surface-variant'
                }`}
                aria-hidden="true"
              >
                expand_more
              </span>
            </div>
          </label>

          {isNative && (
            <div className={isKyoto || isBotanical || isSynth || isCyberpunk || isSwiss ? labelClassSynth : labelClass}>
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className={labelTextClass}>Exact reminders</span>
                  <p
                    className={`mt-0.5 font-body text-[11px] leading-snug ${
                      isKyoto
                        ? 'text-[#A3A89B]'
                        : isBotanical
                        ? 'text-[#526356]'
                        : isSynth
                        ? 'text-[#52525B]'
                        : isCyberpunk
                        ? 'text-[#9D6B82]'
                        : isCockpit
                        ? 'text-[#9CA3AF]'
                        : isSwiss
                        ? 'text-[#52525B]'
                        : isNothing
                        ? 'text-[#71717A]'
                        : 'text-dark-on-surface-variant'
                    }`}
                  >
                    {exactAlarm
                      ? 'On-time alerts enabled. If reminders are delayed, set Battery saver to No restrictions for ATOM in your device settings.'
                      : 'Off — reminders may be delayed a few minutes by Android.'}
                  </p>
                </div>
                {!exactAlarm && (
                  <button
                    type="button"
                    onClick={() => {
                      void openExactAlarmSettings().then((granted) => {
                        setExactAlarm(granted);
                        if (granted) {
                          void syncAgendaReminders(app.store.data.agenda, reminderMinutes);
                        }
                      });
                    }}
                    className={
                      isKyoto
                        ? 'shrink-0 rounded-[6px] border border-[#2F352C] bg-[#141613] px-3 py-1 font-label text-[11px] font-medium text-[#84A96C] transition-colors hover:border-[#84A96C]'
                        : isBotanical
                        ? 'shrink-0 rounded-full border border-[#DCE2D6] bg-[#F3F4EE] px-3 py-1 font-label text-[11px] font-medium text-[#2F4F3E]'
                        : isSynth
                        ? 'shrink-0 rounded-sm border border-[#18181B] bg-[#FF5500] px-3 py-1 font-mono text-[10px] font-bold uppercase text-white'
                        : isCyberpunk
                        ? 'shrink-0 rounded-none border border-[#FFAC41]/60 bg-[#FFAC41]/10 px-3 py-1 font-mono text-[10px] font-bold uppercase text-[#FFAC41]'
                        : isCockpit
                        ? 'shrink-0 rounded-none border border-[#F59E0B]/50 bg-[#F59E0B]/10 px-3 py-1 font-mono text-[10px] font-bold uppercase text-[#F59E0B]'
                        : isSwiss
                        ? 'shrink-0 rounded-none border border-[#0A0A0A] bg-[#0A0A0A] px-3 py-1 font-mono text-[10px] font-medium uppercase text-white'
                        : isNothing
                        ? 'shrink-0 rounded-full border border-white/20 bg-[#18181B] px-3 py-1 font-mono text-[10px] uppercase text-[#F4F4F0]'
                        : isUtility
                        ? 'shrink-0 rounded-none border border-[#84CC16] bg-[#252D20] px-3 py-1 font-mono text-[10px] font-bold uppercase text-[#84CC16]'
                        : 'shrink-0 rounded-full border border-dark-primary/50 bg-dark-primary-container/20 px-3 py-1 font-label text-[11px] font-semibold text-dark-primary transition-colors hover:bg-dark-primary-container/35'
                    }
                  >
                    Enable
                  </button>
                )}
              </div>
            </div>
          )}
        </Section>

        <Section
          squareBadge={isUtility}
          nothing={isNothing}
          cockpit={isCockpit}
          synth={isSynth}
          botanical={isBotanical}
          cyberpunk={isCyberpunk}
          swiss={isSwiss}
          kyoto={isKyoto}
          material={isMaterial}
          icon="eco"
          tone={sectionTone(
            'border-dark-primary/40 bg-dark-primary-container/20 text-dark-primary',
            false
          )}
          title="Appearance & Battery"
          subtitle="Ambient effects & theme"
        >
          <button
            type="button"
            onClick={onOpenThemes}
            className={
              isKyoto
                ? `order-last flex w-full items-center justify-between gap-2 ${KYOTO_SUB} px-3.5 py-3 text-left transition-colors hover:border-[#84A96C]/60`
                : isCyberpunk
                ? 'order-last flex w-full items-center justify-between gap-3 border-l-4 border-[#FF1E56] bg-[#1A0D18] px-3.5 py-3 text-left transition-colors'
                : isBotanical
                ? `order-last flex w-full items-center justify-between gap-2 ${BOT_SUB} px-3.5 py-3 text-left`
                : isSynth
                ? 'synth-config-sub order-last flex w-full items-center justify-between gap-2 px-3.5 py-3 text-left'
                : isCockpit
                ? `order-last flex w-full items-center justify-between gap-2 ${COCKPIT_SUB} px-3.5 py-3 text-left transition-colors hover:border-[#F59E0B]/60`
                : isNothing
                  ? `order-last flex items-center justify-between gap-2 ${NOTHING_SUB} px-3.5 py-3 text-left`
                  : isSwiss
                  ? 'order-last flex w-full items-center justify-between gap-2 border border-[#111111] bg-white px-3.5 py-3 text-left'
                  : isMaterial
                    ? 'order-last flex w-full items-center justify-between gap-2 rounded-[16px] border border-[#D0BCFF]/[0.18] bg-[#2B2930] px-3.5 py-3 text-left transition-colors hover:border-[#D0BCFF]/40'
                  : 'order-last smoked-glass-subcard flex w-full items-center justify-between gap-gutter-sm rounded-sm p-gutter-md text-left transition-colors hover:border-dark-primary/50'
            }
          >
            <div className="min-w-0">
              <span
                className={
                  isKyoto
                    ? 'block text-[13px] font-medium text-[#ECEBE4]'
                    : isCyberpunk
                    ? 'block text-[13px] font-medium text-[#FCE7F3]'
                    : isBotanical
                    ? 'block text-[13px] font-medium text-[#1F2A22]'
                    : isSynth
                    ? 'block font-mono text-[13px] font-medium text-[#18181B]'
                    : isCockpit
                    ? 'block text-[13px] font-medium text-[#ECFDF5]'
                    : isNothing
                      ? 'block text-[13px] font-medium text-[#F4F4F0]'
                      : isEink
                        ? 'block font-body text-[13px] font-medium text-[#1C1917]'
                        : isEditorial
                          ? 'block font-body text-[13px] font-medium text-[#F5EFE6]'
                          : isSwiss
                            ? 'block text-[13px] font-medium text-[#111111]'
                            : isMaterial
                              ? 'block text-[13px] font-medium text-[#E6E0E9]'
                          : 'block font-title text-title-sm text-dark-on-surface'
                }
              >
                {isKyoto ||
                isBotanical ||
                isSynth ||
                isCockpit ||
                isNothing ||
                isEink ||
                isEditorial ||
                isCyberpunk ||
                isSwiss ||
                isMaterial
                  ? 'Theme Selection'
                  : 'Theme'}
              </span>
              <span
                className={
                  isKyoto
                    ? 'block truncate font-mono text-[11px] text-[#84A96C]'
                    : isCyberpunk
                    ? 'block truncate font-mono text-[11px] uppercase text-[#FFAC41]'
                    : isBotanical
                    ? 'block truncate font-mono text-[11px] text-[#4A6B53]'
                    : isSynth
                    ? 'block truncate font-mono text-[11px] text-[#FF5500]'
                    : isCockpit
                    ? 'block truncate font-mono text-[11px] text-[#F59E0B]'
                    : isNothing
                      ? 'block truncate font-mono text-[11px] text-[#D71921]'
                      : isEink
                        ? 'block truncate font-mono text-[11px] text-[#B45309]'
                        : isBrutalist
                          ? 'block truncate font-mono text-mono-xs !text-[#DC2626]'
                          : isSpatial
                            ? 'block truncate font-mono text-mono-xs !text-[#F472B6]'
                            : isEditorial
                              ? 'block truncate font-mono text-[11px] text-[#E5A93C]'
                              : isSwiss
                                ? 'block truncate font-mono text-[11px] text-[#DC2626]'
                                : isMaterial
                                  ? 'block truncate font-mono text-[11px] text-[#D0BCFF]'
                              : 'block truncate font-mono text-mono-xs text-dark-on-surface-variant'
                }
              >
                {isCyberpunk ? (
                  <span className="text-[#FFAC41]">13 // CYBERPUNK CRIMSON</span>
                ) : (
                  `${getTheme(settings.themeId).code} · ${getTheme(settings.themeId).name}`
                )}
              </span>
            </div>
            <span
              className={`material-symbols-outlined shrink-0 ${
                isKyoto
                  ? 'text-[18px] text-[#A3A89B]'
                  : isCyberpunk
                  ? 'text-[18px] text-[#FFAC41]'
                  : isBotanical
                  ? 'text-[18px] text-[#526356]'
                  : isSynth
                  ? 'text-[18px] text-[#52525B]'
                  : isCockpit
                  ? 'text-[18px] text-[#86EFAC]'
                  : isNothing
                    ? 'text-[18px] text-[#8E8E93]'
                    : isSwiss
                      ? 'text-[18px] text-[#52525B]'
                      : isMaterial
                        ? 'text-[18px] text-[#CAC4D0]'
                    : 'text-title-sm text-dark-on-surface-variant'
              }`}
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
            className={
              isKyoto
                ? `flex w-full items-center justify-between gap-2 ${KYOTO_SUB} px-3.5 py-3 text-left`
                : isCyberpunk
                ? 'flex w-full items-center justify-between gap-3 border-l-4 border-[#FF1E56] bg-[#1A0D18] px-3.5 py-3 text-left'
                : isBotanical
                ? `flex w-full items-center justify-between gap-2 ${BOT_SUB} px-3.5 py-3 text-left`
                : isSynth
                ? 'synth-config-sub flex w-full items-center justify-between gap-2 px-3.5 py-3 text-left'
                : isCockpit
                ? `flex w-full items-center justify-between gap-2 ${COCKPIT_SUB} px-3.5 py-3 text-left`
                : isNothing
                  ? `flex items-center justify-between gap-2 ${NOTHING_SUB} px-3.5 py-3 text-left`
                  : isSwiss
                  ? 'flex w-full items-center justify-between gap-2 border border-[#111111] bg-white px-3.5 py-3 text-left'
                  : isMaterial
                    ? 'flex w-full items-center justify-between gap-2 rounded-[16px] border border-[#D0BCFF]/[0.18] bg-[#2B2930] px-3.5 py-3 text-left'
                  : 'smoked-glass-subcard flex w-full items-center justify-between gap-gutter-sm rounded-sm p-gutter-md text-left'
            }
          >
            <span className="min-w-0">
              <span
                className={
                  isKyoto
                    ? 'block text-[13px] font-medium text-[#ECEBE4]'
                    : isCyberpunk
                    ? 'block text-[13px] font-medium text-[#FCE7F3]'
                    : isBotanical
                    ? 'block text-[13px] font-medium text-[#1F2A22]'
                    : isSynth
                    ? 'block font-mono text-[13px] font-medium text-[#18181B]'
                    : isCockpit
                    ? 'block text-[13px] font-medium text-[#ECFDF5]'
                    : isNothing
                      ? 'block text-[13px] font-medium text-[#F4F4F0]'
                      : isEink
                        ? 'block font-body text-[13px] font-medium text-[#1C1917]'
                        : isEditorial
                          ? 'block font-body text-[13px] font-medium text-[#F5EFE6]'
                          : isSwiss
                            ? 'block text-[13px] font-medium text-[#111111]'
                            : isMaterial
                              ? 'block text-[13px] font-medium text-[#E6E0E9]'
                          : 'block font-title text-title-sm text-dark-on-surface'
                }
              >
                Fireflies
              </span>
              {!isEditorial && !isCockpit && !isSynth && !isBotanical && !isCyberpunk && !isSwiss && !isKyoto && !isMaterial && (
                <span
                  className={
                    isNothing
                      ? 'block font-mono text-[11px] text-[#8E8E93]'
                      : 'block font-mono text-mono-xs text-dark-on-surface-variant'
                  }
                >
                  Ambient particles · off saves battery
                </span>
              )}
            </span>
            <span
              aria-hidden="true"
              className={`relative shrink-0 transition-colors ${
                isKyoto
                  ? `h-[26px] w-[46px] rounded-full border ${
                      settings.fireflies
                        ? 'border-[#84A96C] bg-[#84A96C]'
                        : 'border-[#84A96C]/[0.22] bg-[#161915]'
                    }`
                  : isCyberpunk
                  ? `h-[26px] w-[46px] rounded-[2px] border ${
                      settings.fireflies
                        ? 'border-[#FF1E56] bg-[#FF1E56]'
                        : 'border-[#FF1E56]/40 bg-[#09060A]'
                    }`
                  : isBotanical
                  ? `h-[26px] w-[46px] rounded-full border ${
                      settings.fireflies
                        ? 'border-[#4A6B53] bg-[#4A6B53]'
                        : 'border-[#CFD8CA] bg-[#E8ECE1]'
                    }`
                  : isSynth
                  ? `h-[26px] w-[46px] rounded-full border ${
                      settings.fireflies
                        ? 'border-[#FF5500] bg-[#FF5500]'
                        : 'border-[#C9C6BE] bg-[#DFDDD6]'
                    }`
                  : isCockpit
                  ? `h-[26px] w-[46px] rounded-full border ${
                      settings.fireflies
                        ? 'border-[#F59E0B] bg-[#F59E0B]'
                        : 'border-[#F59E0B]/[0.26] bg-[#0D1210]'
                    }`
                  : isNothing
                  ? `h-[26px] w-[46px] rounded-full border ${
                      settings.fireflies ? 'border-[#D71921] bg-[#D71921]' : 'border-white/[0.18] bg-[#0E0E11]'
                    }`
                  : isEink
                    ? `h-[26px] w-[46px] rounded-full border ${
                        settings.fireflies ? 'border-[#B45309] bg-[#B45309]' : 'border-[#1C1917] bg-[#EDE7DA]'
                      }`
                    : isSwiss
                      ? `h-[26px] w-[46px] rounded-full border ${
                          settings.fireflies ? 'border-[#DC2626] bg-[#DC2626]' : 'border-[#111111] bg-white'
                        }`
                    : isUtility
                      ? `h-6 w-11 rounded-[2px] border ${
                          settings.fireflies ? 'border-[#84CC16] bg-[#65A30D]' : 'border-[#333A31] bg-[#0D0F0C]'
                        }`
                      : isMaterial
                        ? `h-[26px] w-[46px] rounded-full border ${
                            settings.fireflies
                              ? 'border-[#D0BCFF] bg-[#D0BCFF]'
                              : 'border-[#D0BCFF]/[0.18] bg-[#2B2930]'
                          }`
                      : `h-6 w-11 rounded-full ${
                          settings.fireflies ? 'bg-dark-primary-container' : 'bg-dark-surface-container-highest'
                        }`
              }`}
            >
              <span
                className={`absolute transition-transform ${
                  isKyoto
                    ? `left-[3px] top-[3px] h-[18px] w-[18px] rounded-full transition-transform ${
                        settings.fireflies
                          ? 'translate-x-[20px] bg-[#141613]'
                          : 'bg-[#ECEBE4]'
                      }`
                    : isCyberpunk
                    ? `left-[3px] top-[3px] h-[18px] w-[18px] rounded-[1px] transition-transform ${
                        settings.fireflies
                          ? 'translate-x-[20px] bg-white'
                          : 'bg-[#FCE7F3]'
                      }`
                    : isBotanical
                    ? `left-[3px] top-[3px] h-[18px] w-[18px] rounded-full transition-colors ${
                        settings.fireflies
                          ? 'translate-x-[20px] bg-white'
                          : 'bg-[#1F2A22]'
                      }`
                    : isSynth
                    ? `left-[3px] top-[3px] h-[18px] w-[18px] rounded-full transition-colors ${
                        settings.fireflies
                          ? 'translate-x-[20px] bg-white'
                          : 'bg-[#18181B]'
                      }`
                    : isCockpit
                    ? `left-[3px] top-[3px] h-[18px] w-[18px] rounded-full ${
                        settings.fireflies ? 'translate-x-[20px] bg-[#0B0E0D]' : 'bg-[#ECFDF5]'
                      }`
                    : isNothing
                    ? `left-[3px] top-[3px] h-[18px] w-[18px] rounded-full bg-white ${
                        settings.fireflies ? 'translate-x-[20px]' : ''
                      }`
                    : isEink
                      ? `left-[3px] top-[3px] h-[18px] w-[18px] rounded-full ${
                          settings.fireflies ? 'translate-x-[20px] bg-[#FAF7F0]' : 'bg-[#1C1917]'
                        }`
                      : isSwiss
                        ? `left-[3px] top-[3px] h-[18px] w-[18px] rounded-full transition-transform ${
                            settings.fireflies ? 'translate-x-[20px] bg-white' : 'bg-[#111111]'
                          }`
                        : isUtility
                        ? `top-0.5 h-4 w-4 rounded-[1px] ${
                            settings.fireflies ? 'translate-x-5 bg-[#0A0E08]' : 'translate-x-0.5 bg-[#E5E9E3]'
                          }`
                        : isMaterial
                        ? `left-[3px] top-[3px] h-[18px] w-[18px] rounded-full transition-transform ${
                            settings.fireflies ? 'translate-x-[20px] bg-[#381E72]' : 'bg-[#E6E0E9]'
                          }`
                        : `top-0.5 h-5 w-5 rounded-full bg-white ${
                            settings.fireflies ? 'translate-x-5' : 'translate-x-0.5'
                          }`
                }`}
              />
            </span>
          </button>
        </Section>

        <Section
          squareBadge={isUtility}
          nothing={isNothing}
          cockpit={isCockpit}
          synth={isSynth}
          botanical={isBotanical}
          cyberpunk={isCyberpunk}
          swiss={isSwiss}
          kyoto={isKyoto}
          material={isMaterial}
          botanicalAlt
          icon="system_update"
          tone={sectionTone('border-dark-tertiary/40 bg-dark-tertiary/20 text-dark-tertiary', true)}
          title="App & Updates"
          subtitle="Version and release channel"
        >
          <div
            className={
              isKyoto
                ? `flex items-center justify-between gap-2 ${KYOTO_SUB} px-3.5 py-3`
                : isCyberpunk
                ? 'flex items-center justify-between gap-3 border-l-4 border-[#FF1E56] bg-[#1A0D18] px-3.5 py-3'
                : isBotanical
                ? `flex items-center justify-between gap-2 ${BOT_SUB} px-3.5 py-3`
                : isSynth
                ? 'synth-config-sub flex items-center justify-between gap-2 px-3.5 py-3'
                : isCockpit
                ? `flex items-center justify-between gap-2 ${COCKPIT_SUB} px-3.5 py-3`
                : isNothing
                  ? `flex items-center justify-between gap-2 ${NOTHING_SUB} px-3.5 py-3`
                  : isSwiss
                  ? 'flex items-center justify-between gap-2 border border-[#111111] bg-white px-3.5 py-3'
                  : isMaterial
                    ? 'flex items-center justify-between gap-2 rounded-[16px] border border-[#D0BCFF]/[0.18] bg-[#2B2930] px-3.5 py-3'
                  : 'smoked-glass-subcard flex items-center justify-between gap-gutter-sm rounded-sm px-gutter-md py-gutter-sm'
            }
          >
            <div className="min-w-0">
              <span
                className={
                  isKyoto
                    ? 'block text-[13px] font-semibold text-[#ECEBE4]'
                    : isCyberpunk
                    ? 'block text-[13px] font-semibold text-[#FCE7F3]'
                    : isBotanical
                    ? 'block text-[13px] font-semibold text-[#1F2A22]'
                    : isSynth
                    ? 'block font-mono text-[13px] font-semibold text-[#18181B]'
                    : isCockpit
                    ? 'block text-[13px] font-semibold text-[#ECFDF5]'
                    : isNothing
                      ? 'block text-[13px] font-semibold text-[#F4F4F0]'
                      : isEink
                        ? 'block font-body text-[13px] font-medium text-[#1C1917]'
                        : isEditorial
                          ? 'block font-body text-[13px] font-semibold text-[#F5EFE6]'
                          : isSwiss
                            ? 'block text-[13px] font-semibold text-[#111111]'
                            : isMaterial
                              ? 'block text-[13px] font-semibold text-[#E6E0E9]'
                          : 'block font-title text-title-sm text-dark-on-surface'
                }
              >
                ATOM Mobile
              </span>
              <span
                className={
                  isKyoto
                    ? 'block font-mono text-[11px] text-[#A3A89B]'
                    : isCyberpunk
                    ? 'block font-mono text-[11px] text-[#9D6B82]'
                    : isBotanical
                    ? 'block font-mono text-[11px] text-[#526356]'
                    : isSynth
                    ? 'block font-mono text-[11px] text-[#52525B]'
                    : isCockpit
                    ? 'block font-mono text-[11px] text-[#86EFAC]'
                    : isNothing
                      ? 'block font-mono text-[11px] text-[#8E8E93]'
                      : isSwiss
                        ? 'block font-mono text-[11px] text-[#52525B]'
                      : 'block font-mono text-mono-xs text-dark-on-surface-variant'
                }
              >
                {updater.installed ? `v${updater.installed.version}` : 'Loading…'}
              </span>
            </div>
            <span
              className={
                isKyoto
                  ? `shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${updateBadgeTone}`
                  : isCyberpunk
                  ? `shrink-0 border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${
                      updater.status === 'error'
                        ? 'border-[#FF1E56] bg-[#FF1E56]/10 text-[#FF1E56]'
                        : updater.status === 'available'
                          ? 'border-[#FFAC41] bg-[#FFAC41]/10 text-[#FFAC41]'
                          : updater.status === 'checking'
                            ? 'border-[#FFAC41] bg-transparent text-[#FFAC41]'
                            : 'border-[#FF1E56] bg-[#FF1E56]/10 text-[#FF1E56]'
                    }`
                  : isBotanical
                  ? `shrink-0 rounded-full border border-[#4A6B53] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#4A6B53] ${
                      updater.status === 'error' ? '!border-[#C26D4A] !text-[#C26D4A]' : ''
                    }`
                  : isSynth
                  ? `synth-config-badge shrink-0 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                      updater.status === 'error' ? '!border-[#DC2626] !text-[#DC2626]' : ''
                    }`
                  : isCockpit
                  ? 'shrink-0 rounded-full border border-[#F59E0B] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#F59E0B]'
                  : isNothing
                    ? 'shrink-0 rounded-full border border-[#D71921] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#D71921]'
                    : isEditorial
                      ? `shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${updateBadgeTone}`
                      : isSwiss
                        ? `shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${updateBadgeTone}`
                        : isMaterial
                          ? 'shrink-0 rounded-full border border-[#D0BCFF] bg-transparent px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#D0BCFF]'
                      : `shrink-0 rounded-full border px-gutter-sm py-0.5 font-mono text-label-sm uppercase ${updateBadgeTone}`
              }
            >
              {(isBotanical || isEditorial || isCockpit || isSynth || isCyberpunk || isSwiss || isKyoto || isMaterial) &&
              updater.status === 'idle'
                ? 'Current'
                : updateBadgeLabel}
            </span>
          </div>

          {(isKyoto ||
            isBotanical ||
            isNothing ||
            isEink ||
            isEditorial ||
            isCockpit ||
            isSynth ||
            isCyberpunk ||
            isSwiss ||
            isMaterial) && (
            <p
              className={
                isCyberpunk
                  ? `font-mono text-[11px] font-bold uppercase tracking-wider ${
                      updater.status === 'error' ? 'text-[#FF1E56]' : 'text-[#FFAC41]'
                    }`
                  : `text-[12px] font-medium ${
                      isBotanical
                        ? 'text-[#4A6B53]'
                        : isSynth
                        ? 'text-[#FF5500]'
                        : isSwiss
                        ? 'text-[#DC2626]'
                        : isCockpit
                        ? 'text-[#F59E0B]'
                        : isNothing
                          ? 'text-[#D71921]'
                          : isEink
                            ? 'text-[#B45309]'
                            : isKyoto
                              ? 'text-[#84A96C]'
                              : isMaterial
                                ? 'text-[#D0BCFF]'
                              : 'text-[#E5A93C]'
                    }`
              }
            >
              {isCyberpunk
                ? cyberpunkStatus
                : isBotanical || isEditorial || isCockpit || isSynth || isSwiss || isKyoto || isMaterial
                  ? editorialStatus
                  : nothingStatus}
            </p>
          )}

          {pendingUpdate && (
            <div
              className={
                isKyoto
                  ? 'flex flex-col gap-3 rounded-[12px] border border-[#84A96C]/[0.22] bg-[#161915] p-4'
                  : isCyberpunk
                  ? 'flex flex-col gap-3 border border-[#FFAC41]/40 bg-[#09060A] p-3.5'
                  : isBotanical
                  ? 'flex flex-col gap-3 rounded-[14px] border border-[#CFD8CA] bg-[#E8ECE1] p-4'
                  : isSynth
                  ? 'synth-config-sub flex flex-col gap-3 p-4'
                  : isCockpit
                  ? `${COCKPIT_SUB} flex flex-col gap-3 p-4`
                  : isNothing
                    ? `${NOTHING_SUB} flex flex-col gap-3 p-4`
                    : isSwiss
                    ? 'flex flex-col gap-3 border border-[#111111] bg-white p-4'
                    : 'smoked-glass-subcard flex flex-col gap-gutter-sm rounded-sm p-gutter-md'
              }
            >
              <div className="min-w-0">
                <span
                  className={
                    isKyoto
                      ? 'block truncate text-[13px] font-semibold text-[#ECEBE4]'
                      : isCyberpunk
                      ? 'block truncate font-headline text-[14px] font-bold uppercase tracking-wide text-white'
                      : isBotanical
                      ? 'block truncate text-[13px] font-semibold text-[#1F2A22]'
                      : isSynth
                      ? 'block truncate font-mono text-[13px] font-semibold text-[#18181B]'
                      : isCockpit
                      ? 'block truncate text-[13px] font-semibold text-[#ECFDF5]'
                      : isSwiss
                      ? 'block truncate text-[13px] font-semibold text-[#111111]'
                      : 'block truncate font-title text-title-sm text-dark-on-surface'
                  }
                >
                  {pendingUpdate.name || `Release v${pendingUpdate.version}`}
                </span>
                <span
                  className={
                    isKyoto
                      ? 'block font-mono text-[11px] text-[#84A96C]'
                      : isCyberpunk
                      ? 'block font-mono text-[11px] text-[#FFAC41]'
                      : isBotanical
                      ? 'block font-mono text-[11px] text-[#4A6B53]'
                      : isSynth
                      ? 'block font-mono text-[11px] text-[#FF5500]'
                      : isCockpit
                      ? 'block font-mono text-[11px] text-[#F59E0B]'
                      : isSwiss
                      ? 'block font-mono text-[11px] text-[#DC2626]'
                      : 'block font-mono text-mono-xs text-dark-primary'
                  }
                >
                  v{pendingUpdate.version}
                  {formatReleaseDate(pendingUpdate.publishedAt)
                    ? ` · ${formatReleaseDate(pendingUpdate.publishedAt)}`
                    : ''}
                </span>
              </div>
              <div
                className={
                  isKyoto
                    ? 'max-h-40 overflow-y-auto no-scrollbar font-body text-[12px] text-[#A3A89B]'
                    : isCyberpunk
                    ? 'no-scrollbar max-h-40 overflow-y-auto font-body text-[12px] text-[#9D6B82]'
                    : isBotanical
                    ? 'no-scrollbar max-h-40 overflow-y-auto font-body text-[12px] text-[#526356]'
                    : isSynth
                    ? 'no-scrollbar max-h-40 overflow-y-auto font-mono text-[12px] text-[#52525B]'
                    : isCockpit
                    ? 'max-h-40 overflow-y-auto no-scrollbar font-body text-[12px] text-[#9CA3AF]'
                    : isSwiss
                    ? 'max-h-40 overflow-y-auto no-scrollbar font-body text-[12px] text-[#52525B]'
                    : 'max-h-40 overflow-y-auto no-scrollbar font-body text-body-sm text-dark-on-surface-variant'
                }
              >
                <ReleaseNotes notes={pendingUpdate.notes} />
              </div>
              <button
                type="button"
                onClick={() => updater.openDownload(pendingUpdate)}
                className={
                  isKyoto
                    ? `${KYOTO_BTN} !text-[#84A96C]`
                    : isCyberpunk
                    ? 'flex w-full items-center justify-center gap-2 rounded-none border border-[#FFAC41]/60 bg-[#FFAC41]/10 px-4 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#FFAC41] transition-colors hover:bg-[#FFAC41]/20'
                    : isBotanical
                    ? `${BOT_BTN} !text-[#4A6B53]`
                    : isSynth
                    ? 'synth-config-btn flex w-full items-center justify-center gap-2 px-4 py-2.5 font-mono text-[13px] font-semibold !text-[#FF5500]'
                    : isCockpit
                    ? `${COCKPIT_BTN} text-[#F59E0B]`
                    : isNothing
                      ? `${NOTHING_BTN} text-[#D71921]`
                      : isSwiss
                      ? `${SWISS_BTN} !text-[#111111]`
                      : isMaterial
                        ? MATERIAL_BTN
                      : 'glass-btn flex w-full items-center justify-center gap-gutter-xs rounded-sm py-2.5 font-label text-label-sm font-semibold text-dark-primary'
                }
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
            className={
              isKyoto
                ? KYOTO_BTN
                : isBotanical
                ? BOT_BTN
                : isSynth
                ? 'synth-config-btn flex w-full items-center justify-center gap-2 px-4 py-2.5 font-mono text-[13px] font-semibold text-[#18181B] disabled:opacity-50'
                : isCockpit
                ? COCKPIT_BTN
                : isNothing
                  ? NOTHING_BTN
                  : isCyberpunk
                    ? CYBER_BTN
                    : isSwiss
                    ? SWISS_BTN
                    : isMaterial
                      ? MATERIAL_BTN
                      : 'glass-btn flex w-full items-center justify-center gap-gutter-sm rounded-sm py-2.5 font-label text-label-lg font-semibold text-dark-primary disabled:opacity-50'
            }
          >
            <span
              className={`material-symbols-outlined ${
                isKyoto || isCockpit || isSynth || isBotanical || isCyberpunk || isSwiss || isMaterial ? 'text-[17px]' : 'text-title-sm'
              } ${isMaterial ? 'text-[#D0BCFF]' : ''} ${
                updater.checking ? 'animate-spin' : ''
              }`}
              aria-hidden="true"
            >
              {updater.checking ? 'progress_activity' : 'refresh'}
            </span>
            {updater.checking ? 'Checking…' : 'Check for updates'}
          </button>
        </Section>

        <Section
          squareBadge={isUtility}
          nothing={isNothing}
          cockpit={isCockpit}
          synth={isSynth}
          botanical={isBotanical}
          cyberpunk={isCyberpunk}
          swiss={isSwiss}
          kyoto={isKyoto}
          material={isMaterial}
          icon="cloud_upload"
          title="Data & Backup"
          subtitle="Export or restore on-device data"
          tone={sectionTone('border-dark-primary/40 bg-dark-primary-container/20 text-dark-primary')}
        >
          <div
            className={
              isKyoto
                ? 'flex items-center justify-between rounded-[12px] border border-[#84A96C]/[0.22] bg-[#161915] px-3.5 py-2.5 font-mono text-[11px] text-[#A3A89B]'
                : isCyberpunk
                ? 'flex items-center justify-between gap-2 border-l-4 border-[#FF1E56] bg-[#1A0D18] px-3.5 py-2.5 font-mono text-[11px] text-[#9D6B82]'
                : isBotanical
                ? `flex items-center justify-between ${BOT_SUB} px-3.5 py-2.5 font-mono text-[11px] text-[#526356]`
                : isSynth
                ? 'synth-config-sub flex items-center justify-between px-3.5 py-2.5 font-mono text-[11px] text-[#52525B]'
                : isCockpit
                ? `flex items-center justify-between ${COCKPIT_SUB} px-3.5 py-2.5 font-mono text-[11px] text-[#86EFAC]`
                : isNothing
                  ? `flex items-center justify-between ${NOTHING_SUB} px-3.5 py-2.5 font-mono text-[11px] text-[#8E8E93]`
                  : isSwiss
                  ? 'flex items-center justify-between border border-[#111111] bg-white px-3.5 py-2.5 font-mono text-[11px] text-[#52525B]'
                  : isMaterial
                    ? 'flex items-center justify-between rounded-[16px] border border-[#D0BCFF]/[0.18] bg-[#2B2930] px-3.5 py-2.5 font-mono text-[11px] text-[#CAC4D0]'
                  : 'smoked-glass-subcard flex items-center justify-between rounded-sm px-gutter-md py-gutter-sm font-mono text-mono-xs text-dark-on-surface-variant'
            }
          >
            <span>
              {app.store.data.checklist.length} tasks · {app.store.data.agenda.length} events · {app.store.data.notes.length} logs
            </span>
            <span className={isCyberpunk ? 'uppercase tracking-wide text-[#FFAC41]' : undefined}>
              On-device JSON
            </span>
          </div>
          <div
            className={
              isKyoto || isCockpit || isSynth || isBotanical || isCyberpunk || isSwiss || isMaterial
                ? 'grid grid-cols-2 gap-3'
                : 'grid grid-cols-2 gap-gutter-sm'
            }
          >
            <button
              type="button"
              disabled={exportState === 'saving'}
              onClick={() => void handleExport()}
              className={
                isKyoto
                  ? `flex items-center justify-center gap-2 rounded-[12px] border bg-[#161915] px-3 py-2.5 text-[13px] font-semibold transition-transform active:scale-[0.98] disabled:opacity-70 ${
                      exportState === 'done'
                        ? 'border-[#84A96C] text-[#84A96C]'
                        : exportState === 'error'
                          ? 'border-[#D96B43] text-[#D96B43]'
                          : 'border-[#84A96C]/[0.22] text-[#ECEBE4]'
                    }`
                  : isCyberpunk
                  ? `flex items-center justify-center gap-2 rounded-none border px-3 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors disabled:opacity-70 ${
                      exportState === 'done'
                        ? 'border-[#10B981]/60 bg-[#10B981]/10 text-[#10B981]'
                        : exportState === 'error'
                          ? 'border-[#FF1E56]/60 bg-[#FF1E56]/10 text-[#FF1E56]'
                          : 'border-[#FF1E56]/50 bg-[#160B14] text-white hover:border-[#FFAC41] hover:text-[#FFAC41]'
                    }`
                  : isBotanical
                  ? `flex items-center justify-center gap-2 rounded-[14px] border bg-[#E8ECE1] px-3 py-2.5 text-[13px] font-semibold transition-transform active:scale-[0.98] disabled:opacity-70 ${
                      exportState === 'done'
                        ? 'border-[#4A6B53]/60 text-[#4A6B53]'
                        : exportState === 'error'
                          ? 'border-[#C26D4A]/60 text-[#C26D4A]'
                          : 'border-[#CFD8CA] text-[#1F2A22]'
                    }`
                  : isSynth
                  ? `synth-config-btn flex items-center justify-center gap-2 px-3 py-2.5 font-mono text-[13px] font-semibold text-[#FF5500] transition-transform active:scale-[0.98] disabled:opacity-70 ${
                      exportState === 'done'
                        ? '!border-[#10B981] !text-[#10B981]'
                        : exportState === 'error'
                          ? '!border-[#DC2626] !text-[#DC2626]'
                          : ''
                    }`
                  : isCockpit
                  ? `flex items-center justify-center gap-2 rounded-md border bg-[#0D1210] px-3 py-2.5 text-[13px] font-semibold transition-transform active:scale-[0.98] disabled:opacity-70 ${
                      exportState === 'done'
                        ? 'border-[#10B981]/50 text-[#10B981]'
                        : exportState === 'error'
                          ? 'border-[#EF4444]/50 text-[#EF4444]'
                          : 'border-[#F59E0B]/[0.26] text-[#ECFDF5]'
                    }`
                  : isNothing
                  ? `${NOTHING_BTN} ${
                      exportState === 'done'
                        ? 'border-[#22C55E] text-[#22C55E]'
                        : exportState === 'error'
                          ? 'border-[#EF4444] text-[#EF4444]'
                          : ''
                    }`
                  : isSwiss
                  ? `flex items-center justify-center gap-2 border bg-white px-3 py-2.5 text-[13px] font-semibold text-[#111111] transition-transform active:scale-[0.98] disabled:opacity-70 ${
                      exportState === 'done'
                        ? 'border-[#16A34A] text-[#16A34A]'
                        : exportState === 'error'
                          ? 'border-[#DC2626] text-[#DC2626]'
                          : 'border-[#111111]'
                    }`
                  : isMaterial
                  ? `flex items-center justify-center gap-2 rounded-[16px] border bg-[#2B2930] px-3 py-2.5 font-label text-[13px] font-semibold transition-transform active:scale-[0.98] disabled:opacity-70 ${
                      exportState === 'done'
                        ? 'border-[#D0BCFF] text-[#D0BCFF]'
                        : exportState === 'error'
                          ? 'border-dark-error/50 text-dark-error'
                          : 'border-[#D0BCFF]/[0.18] text-[#E6E0E9]'
                    }`
                  : `glass-btn flex items-center justify-center gap-gutter-xs rounded-sm py-2.5 font-label text-label-sm font-semibold transition-all duration-200 disabled:opacity-70 ${
                      exportState === 'done'
                        ? 'border-dark-secondary/50 bg-dark-secondary/15 text-dark-secondary'
                        : exportState === 'error'
                          ? 'border-dark-error/50 bg-dark-error/15 text-dark-error'
                          : 'text-dark-primary'
                    }`
              }
            >
              <span
                className={`material-symbols-outlined ${
                  isKyoto || isSynth || isBotanical || isCyberpunk || isSwiss || isMaterial ? 'text-[17px]' : 'text-[16px]'
                } ${exportState === 'saving' ? 'animate-spin' : ''}`}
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
            <label
              className={
                isKyoto
                  ? 'flex cursor-pointer items-center justify-center gap-2 rounded-[12px] border border-[#84A96C]/[0.22] bg-[#161915] px-3 py-2.5 text-[13px] font-semibold text-[#ECEBE4] transition-transform active:scale-[0.98]'
                  : isCyberpunk
                  ? 'flex cursor-pointer items-center justify-center gap-2 rounded-none border border-[#FF1E56]/50 bg-[#160B14] px-3 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider text-white transition-colors hover:border-[#FFAC41] hover:text-[#FFAC41]'
                  : isBotanical
                  ? 'flex cursor-pointer items-center justify-center gap-2 rounded-[14px] border border-[#CFD8CA] bg-[#E8ECE1] px-3 py-2.5 text-[13px] font-semibold text-[#1F2A22]'
                  : isSynth
                  ? 'synth-config-btn flex cursor-pointer items-center justify-center gap-2 px-3 py-2.5 font-mono text-[13px] font-semibold text-[#18181B]'
                  : isSwiss
                  ? 'flex cursor-pointer items-center justify-center gap-2 border border-[#111111] bg-white px-3 py-2.5 text-[13px] font-semibold text-[#111111]'
                  : isCockpit
                  ? `${COCKPIT_BTN} cursor-pointer`
                  : isNothing
                    ? `${NOTHING_BTN} cursor-pointer`
                    : isMaterial
                      ? 'flex cursor-pointer items-center justify-center gap-2 rounded-[16px] border border-[#D0BCFF]/[0.18] bg-[#2B2930] px-3 py-2.5 font-label text-[13px] font-semibold text-[#E6E0E9] transition-transform active:scale-[0.98]'
                    : 'glass-btn flex cursor-pointer items-center justify-center gap-gutter-xs rounded-sm py-2.5 font-label text-label-sm font-semibold text-dark-on-surface'
              }
            >
              <span
                className={`material-symbols-outlined ${
                  isKyoto || isSynth || isBotanical || isCyberpunk || isSwiss || isMaterial ? 'text-[17px]' : 'text-[16px]'
                }`}
                aria-hidden="true"
              >
                download
              </span>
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

        <p
          className={
            isKyoto
              ? 'text-center text-[11px] leading-relaxed text-[#A3A89B]'
              : isCyberpunk
              ? 'text-center text-[11px] leading-relaxed text-[#9D6B82]'
              : isBotanical
              ? 'text-center text-[11px] leading-relaxed text-[#526356]'
              : isSynth
              ? 'text-center font-mono text-[11px] leading-relaxed text-[#52525B]'
              : isCockpit
              ? 'text-center font-body text-[11px] leading-relaxed text-[#86EFAC]'
              : isNothing
                ? 'text-center font-body text-[11px] leading-relaxed text-[#8E8E93]'
                : isSwiss
                ? 'text-center text-[11px] leading-relaxed text-[#52525B]'
                : isMaterial
                  ? 'px-2 text-center text-[11px] leading-relaxed text-[#CAC4D0]'
                : 'text-center font-body text-body-sm text-dark-on-surface-variant'
          }
        >
          ATOM runs on your phone. Data, key and settings never leave this device except in calls to
          Google's Gemini API and an optional update check against GitHub.
        </p>

        <p
          className={
            isKyoto
              ? 'text-center font-mono text-[11px] text-[#A3A89B]'
              : isCyberpunk
              ? 'text-center font-mono text-[11px] text-[#9D6B82]'
              : isBotanical
              ? 'text-center font-mono text-[11px] text-[#526356]'
              : isSynth
              ? 'text-center font-mono text-[11px] text-[#52525B]'
              : isCockpit
              ? 'text-center font-mono text-[11px] text-[#86EFAC]'
              : isNothing
                ? 'text-center font-mono text-[11px] text-[#8E8E93]'
                : isSwiss
                ? 'text-center font-mono text-[11px] text-[#52525B]'
                : isMaterial
                  ? 'px-2 -mt-2 text-center font-mono text-[11px] leading-relaxed text-[#CAC4D0]'
                : 'text-center font-mono text-mono-xs text-dark-on-surface-variant'
          }
        >
          {`ATOM Mobile${updater.installed ? ` · v${updater.installed.version}` : ''} · standalone`}
        </p>
      </main>
    </div>
  );
}
