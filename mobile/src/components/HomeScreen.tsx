import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { AtomApp } from '../hooks/useAtomApp';
import { getTheme } from '../lib/themes';
import type { ChecklistTag } from '../lib/types';
import { AgendaCardView } from './cards/AgendaCardView';
import { ChatCardView } from './cards/ChatCardView';
import { ChecklistCardView } from './cards/ChecklistCardView';
import { LogsCardView } from './cards/LogsCardView';
import { NotesCardView } from './cards/NotesCardView';

export type CardId = 'checklist' | 'logs' | 'notes' | 'agenda' | 'chat';

const CHECKLIST_TAGS: ChecklistTag[] = ['today', 'work', 'errands'];

const TRAY: Array<{ id: CardId; icon: string; label: string; shortLabel: string }> = [
  { id: 'checklist', icon: 'checklist', label: 'Daily Tasks', shortLabel: 'Tasks' },
  { id: 'logs', icon: 'history', label: 'Logs', shortLabel: 'Logs' },
  { id: 'agenda', icon: 'calendar_today', label: 'Agenda & Events', shortLabel: 'Agenda' },
  { id: 'notes', icon: 'description', label: 'Notes', shortLabel: 'Notes' },
  { id: 'chat', icon: 'chat_bubble', label: 'Atom Chat', shortLabel: 'Chat' }
];

const STATUS: Record<string, { label: string; pill: string; dot: string }> = {
  idle: {
    label: 'IDLE',
    pill: 'border-dark-outline-variant bg-dark-surface-container-high text-dark-on-surface-variant',
    dot: 'bg-dark-outline'
  },
  listening: {
    label: 'LISTENING',
    pill: 'border-dark-secondary/40 bg-dark-secondary/15 text-dark-secondary',
    dot: 'bg-dark-secondary'
  },
  thinking: {
    label: 'THINKING',
    pill: 'border-dark-tertiary/40 bg-dark-tertiary/15 text-dark-tertiary',
    dot: 'bg-dark-tertiary'
  },
  speaking: {
    label: 'SPEAKING',
    pill: 'border-dark-primary/40 bg-dark-primary-container/15 text-dark-primary',
    dot: 'bg-dark-primary'
  }
};

interface HomeScreenProps {
  app: AtomApp;
  activeCard: CardId | null;
  setActiveCard: Dispatch<SetStateAction<CardId | null>>;
  activeChatSessionId: string | null;
  setActiveChatSessionId: Dispatch<SetStateAction<string | null>>;
  onOpenVoice: () => void;
  onOpenConfig: () => void;
  voiceMinimized?: boolean;
}

export function HomeScreen({
  app,
  activeCard,
  setActiveCard,
  activeChatSessionId,
  setActiveChatSessionId,
  onOpenVoice,
  onOpenConfig,
  voiceMinimized = false
}: HomeScreenProps) {
  const { data } = app.store;
  const [checklistTag, setChecklistTag] = useState<ChecklistTag>('today');
  useEffect(() => {
    if (activeCard !== 'checklist') return;
    let bestTag: ChecklistTag = 'today';
    let bestCount = 0;
    for (const candidate of CHECKLIST_TAGS) {
      const count = data.checklist.filter(
        (item) => item.tag === candidate && !item.completed
      ).length;
      if (count > bestCount) {
        bestCount = count;
        bestTag = candidate;
      }
    }
    setChecklistTag(bestTag);
    // Only pick the default category when the Daily Task page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCard]);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (touch) swipeStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    const touch = e.changedTouches[0];
    if (!start || !touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    const idx = TRAY.findIndex((item) => item.id === activeCard);
    if (idx < 0) {
      setActiveCard(TRAY[0].id);
      return;
    }
    const nextIdx = dx < 0 ? Math.min(TRAY.length - 1, idx + 1) : Math.max(0, idx - 1);
    if (nextIdx !== idx) setActiveCard(TRAY[nextIdx].id);
  };
  const theme = getTheme(data.settings.themeId);
  const isNiagara = theme.id === 'niagara';
  const isUtility = theme.id === 'utility';
  const isNothing = theme.id === 'nothing';
  const isEditorial = theme.id === 'editorial';
  const isCockpit = theme.id === 'cockpit';
  const isBotanical = theme.id === 'botanical';
  const isCyberpunk = theme.id === 'cyberpunk';
  const isSwiss = theme.id === 'swiss';
  const isKyoto = theme.id === 'kyoto';
  const status = STATUS[app.status] ?? STATUS.idle;
  const hasApiKey = app.hasApiKey;

  const activeTasks = data.checklist.filter((item) => !item.completed).length;
  const activeInCurrentTag = data.checklist.filter(
    (item) => item.tag === checklistTag && !item.completed
  ).length;
  const upcomingEvents = data.agenda.filter(
    (event) => new Date(event.startIso).getTime() >= Date.now()
  ).length;

  const cycleChecklistTag = () => {
    setChecklistTag((current) => {
      const idx = CHECKLIST_TAGS.indexOf(current);
      return CHECKLIST_TAGS[(idx + 1) % CHECKLIST_TAGS.length];
    });
  };

  const headerOuterClass = isNothing
    ? `relative z-30 shrink-0 px-gutter-md pb-2 ${voiceMinimized ? 'pt-1' : 'pt-gutter-md safe-top'}`
    : isCyberpunk
      ? `relative z-30 shrink-0 px-gutter-md ${voiceMinimized ? 'pt-1' : 'pt-gutter-md safe-top'}`
      : theme.id === 'terminal'
      ? `relative z-30 shrink-0 px-2.5 pb-1 ${voiceMinimized ? 'pt-1' : 'pt-gutter-md safe-top'}`
      : isCockpit
        ? `relative z-30 shrink-0 px-gutter-md ${voiceMinimized ? 'pt-1' : 'pt-gutter-md safe-top'}`
        : theme.id === 'synth'
          ? `relative z-30 shrink-0 px-gutter-md pb-2 ${voiceMinimized ? 'pt-1' : 'pt-gutter-md safe-top'}`
          : isBotanical
            ? `relative z-30 shrink-0 px-gutter-lg pb-1 ${voiceMinimized ? 'pt-1' : 'pt-gutter-lg safe-top'}`
            : isKyoto
              ? `relative z-30 shrink-0 px-gutter-lg ${voiceMinimized ? 'pt-1' : 'pt-gutter-lg safe-top'}`
              : theme.headerStyle === 'flat-bordered'
          ? `relative z-30 shrink-0 ${isUtility || isSwiss ? 'pb-0' : 'pb-1'} ${voiceMinimized ? 'pt-0' : 'safe-top'}`
          : `relative z-30 shrink-0 px-2.5 pb-1 ${voiceMinimized ? 'pt-1' : 'pt-gutter-md safe-top'}`;

  const headerInnerClass = isNothing
    ? 'flex items-center justify-between gap-gutter-sm rounded-full border border-white/[0.15] bg-[#18181B] px-gutter-md py-2.5'
    : isCyberpunk
      ? 'cyber-chamfer flex items-center justify-between gap-gutter-sm border border-[#FF1E56]/50 bg-[#160B14] px-gutter-md py-2.5'
      : theme.id === 'terminal'
      ? 'flex items-center justify-between gap-2 border border-[#10B981]/40 bg-[#08120B] px-3 py-2'
      : isCockpit
        ? 'flex items-center justify-between gap-gutter-sm border border-[#232A27] bg-[#101513] px-gutter-md py-2.5'
        : theme.id === 'synth'
          ? 'flex items-center justify-between gap-gutter-sm rounded-md border border-[#C5C1B8] bg-[#DCD9D2] px-gutter-md py-2.5 shadow-[0_4px_10px_rgba(28,28,26,0.10)]'
          : isBotanical
            ? 'flex items-center justify-between gap-gutter-sm py-1'
            : isKyoto
              ? 'flex items-center justify-between gap-gutter-sm border-b border-[#292E26] pb-gutter-sm'
              : theme.headerStyle === 'floating-pill'
          ? 'smoked-glass-panel flex items-center justify-between gap-gutter-sm rounded-full px-gutter-md py-2'
          : theme.headerStyle === 'flat-bordered'
            ? `flex items-center justify-between gap-gutter-sm bg-dark-surface-container px-gutter-md ${
                isSwiss
                  ? 'border-b-2 border-dark-outline py-3'
                  : `py-2.5 ${
                      theme.id === 'cyberpunk'
                        ? 'border-b-2 border-dark-outline'
                        : 'border-b border-dark-outline-variant'
                    }`
              }`
            : isNiagara
              ? 'flex items-center justify-between gap-gutter-sm px-2 py-2.5'
              : theme.id === 'editorial'
                ? 'flex items-center justify-between gap-gutter-sm px-2 py-2'
                : theme.headerStyle === 'minimal-rule'
                  ? 'flex items-center justify-between gap-gutter-sm border-b border-dark-outline-variant/60 px-2 py-2.5'
                  : 'smoked-glass-panel flex items-center justify-between gap-gutter-sm rounded-lg px-gutter-md py-gutter-sm';

  const isDockedNav = theme.navStyle === 'docked-grid' || theme.navStyle === 'minimal-rail';
  const navWrapperClass = isNothing || isKyoto
    ? 'fixed left-1/2 z-40 w-[calc(100%-32px)] max-w-[398px] -translate-x-1/2'
    : theme.id === 'synth'
      ? 'fixed left-1/2 z-40 w-[calc(100%-32px)] max-w-[398px] -translate-x-1/2'
      : isBotanical
        ? 'fixed left-1/2 z-40 w-[calc(100%-32px)] max-w-[398px] -translate-x-1/2'
        : isDockedNav
        ? 'fixed bottom-0 left-1/2 z-40 w-full max-w-[430px] -translate-x-1/2'
        : 'fixed left-1/2 z-40 w-[calc(100%-24px)] max-w-[404px] -translate-x-1/2';

  const navWrapperStyle = isDockedNav
    ? undefined
    : { bottom: 'calc(env(safe-area-inset-bottom, 0px) + 1rem)' };

  const navInnerStyle = isDockedNav
    ? {
        paddingBottom: isCockpit
          ? 'calc(env(safe-area-inset-bottom, 0px) + 8px)'
          : 'env(safe-area-inset-bottom, 0px)'
      }
    : undefined;

  const navInnerClass =
    theme.navStyle === 'docked-grid'
      ? `atom-nav-dock grid grid-cols-5 border-t ${
          theme.id === 'terminal'
            ? 'border-t border-[#10B981]/40 bg-[#08120B] px-2 py-2'
            : isCockpit
              ? 'border-t border-[#232A27] bg-[#101513] px-2 py-2'
              : theme.id === 'swiss'
                ? 'border-t-2 border-dark-outline divide-x divide-dark-outline'
                : theme.id === 'cyberpunk'
                  ? 'border-t-2 border-[#FF1E56] bg-[#120911] px-2 py-2'
                  : 'border-dark-outline-variant'
        }`
      : theme.navStyle === 'minimal-rail'
        ? 'atom-nav-dock grid grid-cols-5 border-t border-dark-outline-variant/60 px-1 py-1.5'
        : theme.navStyle === 'floating-box'
          ? theme.id === 'synth'
            ? 'atom-nav-dock flex items-center justify-around rounded-md border border-[#C5C1B8] bg-[#DCD9D2] px-3 py-2'
            : 'atom-nav-dock flex items-center justify-around rounded-sm px-2 py-2'
          : isBotanical
            ? 'atom-nav-dock flex items-center justify-around rounded-full bg-[#1E2D24] px-3 py-2'
            : 'atom-nav-dock flex items-center justify-around rounded-full px-3 py-2';

  const showTelemetryBar = false;

  const brandLabel =
    theme.id === 'nothing'
      ? 'ATOM // OS'
      : theme.id === 'cyberpunk'
        ? 'ATOM // 2077'
        : theme.id === 'synth'
          ? 'ATOM-01'
          : theme.id === 'botanical'
            ? 'Atom'
            : isKyoto
              ? 'Atom'
              : theme.id === 'terminal'
              ? '[ATOM_OS]'
              : isEditorial
                ? 'Atom'
                : 'ATOM';

  return (
    <div
      className={`relative z-10 mx-auto flex min-h-0 w-full max-w-[430px] flex-1 flex-col overflow-hidden ${
        theme.id === 'swiss' ? 'border-x border-dark-outline' : ''
      }`}
      style={{
        paddingBottom:
          theme.id === 'swiss'
            ? 'calc(env(safe-area-inset-bottom, 0px) + 40px)'
            : `calc(env(safe-area-inset-bottom, 0px) + ${isDockedNav ? '76px' : '90px'})`
      }}
    >
      <header className={headerOuterClass}>
        <div
          className={`${headerInnerClass} ${
            theme.id === 'brutalist' ? '!bg-[#D9F99D] !text-[#111111]' : ''
          }`}
        >
          <div className="flex items-center gap-gutter-sm">
            {isCockpit && <span className="h-6 w-1.5 shrink-0 bg-[#F59E0B]" />}
            {isCyberpunk && <span className="h-5 w-2 shrink-0 bg-[#FF1E56]" />}
            {isNiagara ? (
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#86EFAC]/40 bg-[#86EFAC]/15 text-[#86EFAC]">
                <span className="material-symbols-outlined flex items-center justify-center text-[16px]" aria-hidden="true">
                  flare
                </span>
              </span>
            ) : isUtility ? (
              <span className="material-symbols-outlined text-[22px] text-[#84CC16]" aria-hidden="true">
                smart_toy
              </span>
            ) : theme.id === 'nothing' ? (
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#D71921]" />
            ) : theme.id === 'synth' ? (
              <span className="h-3 w-3 shrink-0 rounded-full bg-[#FF5500]" />
            ) : theme.id === 'swiss' ? (
              <span className="inline-block h-4 w-4 shrink-0 bg-[#DC2626]" />
            ) : theme.id === 'brutalist' ? (
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#111111] font-mono text-body-sm font-bold text-[#D9F99D]">
                A
              </span>
            ) : theme.id === 'material' ? (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#4F378B] text-[#EADDFF]">
                <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                  auto_awesome
                </span>
              </span>
            ) : theme.id === 'spatial' ? (
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#C084FC]/50 bg-[#C084FC]/20 text-[#E9D5FF]">
                <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                  auto_awesome
                </span>
              </span>
            ) : isBotanical ? (
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#DDE6DA] text-[#2F4F3E]">
                <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                  eco
                </span>
              </span>
            ) : isKyoto ? (
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#84A96C]" />
            ) : isCyberpunk ? null : theme.id === 'eink' || theme.id === 'terminal' || isEditorial || isCockpit ? null : (
              <img
                src="/atom.svg"
                alt="ATOM logo"
                className="h-9 w-9 shrink-0 rounded-sm shadow-[0_0_14px_rgb(var(--c-primary)/0.25)]"
              />
            )}
            <div
              className={
                isCockpit
                  ? 'flex flex-col'
                  : isUtility
                    ? 'flex flex-col'
                    : isSwiss
                      ? 'flex items-center gap-gutter-sm'
                      : isCyberpunk
                      ? 'flex items-center gap-gutter-sm'
                      : isKyoto
                      ? 'flex items-center gap-gutter-sm'
                      : isEditorial
                      ? 'flex items-center gap-gutter-sm'
                      : 'flex items-center gap-gutter-xs'
              }
            >
              <span
                className={
                  isCockpit
                    ? 'block font-headline text-title-sm uppercase leading-none tracking-widest text-white'
                    : isSwiss
                      ? 'font-headline text-headline-md font-bold uppercase tracking-tight text-[#0A0A0A]'
                      : isCyberpunk
                      ? 'font-headline text-headline-md font-bold tracking-widest text-white'
                      : isNothing
                        ? 'font-headline text-headline-md uppercase tracking-wider text-[#F4F4F0]'
                        : theme.id === 'terminal'
                          ? 'font-mono text-body-md font-bold text-[#34D399]'
                          : isEditorial
                            ? 'font-headline text-headline-lg text-[#EFE7DE]'
                            : theme.id === 'synth'
                              ? 'font-mono text-title-sm font-bold tracking-wider text-[#1C1C1A]'
                              : isKyoto
                                ? 'font-headline text-headline-lg text-[#EAE6DF]'
                                : isBotanical
                                ? 'font-headline text-headline-lg font-bold text-[#1E2D24]'
                                : 'font-headline text-headline-md tracking-tight text-dark-on-surface'
                }
              >
                {isUtility
                  ? 'ATOM Mobile'
                  : theme.id === 'terminal'
                    ? 'root@ATOM:~#'
                    : isCockpit
                      ? 'ATOM HUD'
                      : brandLabel}
              </span>
              {isCockpit ? (
                <span className="font-mono text-[10px] text-[#F59E0B]">
                  SYS // {status.label} · SYNC OK
                </span>
              ) : isSwiss ? (
                <span className="font-mono text-[10px] uppercase text-[#525252]">
                  {status.label}
                </span>
              ) : isCyberpunk ? (
                <span className="font-mono text-[11px] text-[#FFAC41]">[{status.label}]</span>
              ) : isNiagara ? (
                <span className="font-mono text-mono-xs uppercase text-[#86EFAC]">
                  · {status.label}
                </span>
              ) : isUtility ? (
                <span className="font-mono text-[10px] uppercase text-[#9CA3AF]">
                  STATUS: {status.label}
                </span>
              ) : theme.id === 'terminal' ? (
                <span className="font-mono text-[11px] uppercase text-[#FBBF24]">
                  [{status.label}]
                </span>
              ) : isNothing ? (
                <span className="rounded-full border border-white/[0.20] px-2 py-0.5 font-mono text-[11px] text-[#A1A1AA]">
                  {status.label}
                </span>
              ) : isEditorial ? (
                <span className="rounded-full bg-[#26201C] px-2 py-0.5 font-mono text-mono-xs uppercase text-[#D4A373]">
                  {status.label}
                </span>
              ) : theme.id === 'synth' ? (
                <span className="rounded-sm bg-[#222220] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-[#EAB308]">
                  {status.label}
                </span>
              ) : isKyoto ? (
                <span className="font-mono text-[10px] text-[#84A96C]">· {status.label}</span>
              ) : isBotanical ? (
                <span className="flex items-center gap-1.5 rounded-full bg-[#E5EAE1] px-2.5 py-0.5 font-mono text-[10px] text-[#4E6B58]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#4E6B58]" />
                  {status.label}
                </span>
              ) : (
                <span
                  className={`flex items-center gap-1 rounded-full border px-gutter-sm py-0.5 font-mono text-label-sm uppercase ${status.pill}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                  {status.label}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-gutter-xs">
            {isUtility ? (
              <>
                <button
                  type="button"
                  onClick={onOpenConfig}
                  className="border border-[#384036] bg-[#282E26] px-2.5 py-1 font-mono text-[11px] font-medium uppercase text-[#E2E6ED]"
                >
                  CONFIG
                </button>
                <button
                  type="button"
                  onClick={onOpenVoice}
                  className="bg-[#84CC16] px-2.5 py-1 font-mono text-[11px] font-bold uppercase text-[#142202]"
                >
                  VOICE
                </button>
              </>
            ) : theme.id === 'terminal' ? (
              <>
                <button
                  type="button"
                  onClick={onOpenConfig}
                  aria-label="Open Configuration"
                  className="border border-[#10B981]/40 px-2 py-1 font-mono text-[11px] uppercase text-[#34D399]"
                >
                  CFG
                </button>
                <button
                  type="button"
                  onClick={onOpenVoice}
                  aria-label="Open Voice Mode"
                  className="bg-[#10B981] px-2 py-1 font-mono text-[11px] font-bold uppercase text-[#042F21]"
                >
                  VOICE
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onOpenConfig}
                  aria-label="Open Configuration"
                  className={`relative inline-flex h-9 w-9 items-center justify-center transition-colors ${
                    isSwiss
                      ? 'rounded-none border border-[#0A0A0A] bg-white text-[#0A0A0A] hover:text-[#0A0A0A]'
                      : isCyberpunk
                      ? 'border border-[#FF1E56]/40 bg-[#24101E] text-[#FFAC41] hover:text-[#FFAC41]'
                      : isCockpit
                      ? 'border border-[#232A27] bg-[#161D1A] text-[#9CA3AF] hover:text-white'
                      : isKyoto
                      ? 'rounded-full border border-[#2F352C] hover:text-[#EAE6DF]'
                      : `rounded-full hover:text-dark-on-surface ${
                          isNothing
                            ? 'border border-white/[0.15]'
                            : isNiagara
                              ? ''
                              : isEditorial
                              ? 'bg-[#241E1A] text-[#C8BEB4] hover:bg-[#2E2722] hover:text-[#EFE7DE]'
                              : theme.id === 'synth'
                                ? 'te-key border border-[#C5C1B8] bg-[#F5F4F0] text-[#1C1C1A] hover:text-[#1C1C1A]'
                                : isBotanical
                                  ? 'bg-[#E8ECE4] text-[#2F4F3E] hover:text-[#2F4F3E]'
                                  : 'tray-glass-idle'
                        }`
                  } ${
                    hasApiKey
                      ? isSwiss
                        ? 'text-[#0A0A0A]'
                        : isCyberpunk
                        ? 'text-[#FFAC41]'
                        : isCockpit
                        ? 'text-[#9CA3AF]'
                        : isNothing
                          ? 'text-[#F4F4F0]'
                          : isEditorial
                            ? 'text-[#C8BEB4]'
                            : theme.id === 'synth'
                              ? 'text-[#1C1C1A]'
                              : isKyoto
                                ? 'text-[#B9B4AA]'
                                : isBotanical
                                ? 'text-[#2F4F3E]'
                                : 'text-dark-on-surface-variant'
                      : 'text-warning'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined ${
                      isSwiss
                        ? 'text-title-sm'
                        : isCyberpunk
                        ? 'text-title-sm'
                        : isEditorial
                          ? 'text-[16px]'
                          : isCockpit
                            ? 'text-[18px]'
                            : isBotanical || isKyoto
                              ? 'text-title-sm'
                              : 'text-[19px]'
                    }`}
                    aria-hidden="true"
                  >
                    tune
                  </span>
                  {!hasApiKey && (
                    <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-warning" />
                  )}
                </button>
                {!isNiagara && (
                  <button
                    type="button"
                    onClick={onOpenVoice}
                    aria-label="Open Voice Mode"
                    className={
                      isSwiss
                        ? 'inline-flex h-9 w-9 items-center justify-center rounded-none bg-[#DC2626] text-white transition-colors hover:text-white'
                        : isCyberpunk
                        ? 'inline-flex h-9 w-9 items-center justify-center bg-[#FF1E56] text-white transition-colors hover:text-white'
                        : isCockpit
                        ? 'inline-flex h-9 w-9 items-center justify-center border border-[#F59E0B]/60 bg-[#F59E0B]/20 text-[#F59E0B] transition-colors hover:bg-[#F59E0B]/30'
                        : isKyoto
                        ? 'inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#84A96C] text-[#141613] transition-colors hover:bg-[#93B87B] hover:text-[#141613]'
                        : isNothing
                          ? 'inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.30] bg-[#18181B] text-[#F4F4F0] transition-colors hover:text-dark-on-surface'
                          : isEditorial
                            ? 'inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#D4A373] text-[#161311] transition-colors hover:bg-[#E0B184]'
                            : theme.id === 'synth'
                              ? 'te-key-orange inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#FF5500] text-white transition-colors hover:text-white'
                              : isBotanical
                                ? 'inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#2F4F3E] text-[#F3F4EE] transition-colors hover:text-[#F3F4EE]'
                                : 'tray-glass-active inline-flex h-9 w-9 items-center justify-center rounded-full text-dark-primary transition-colors hover:text-dark-on-surface'
                    }
                  >
                    <span
                      className={`material-symbols-outlined ${
                        isSwiss
                          ? 'text-title-sm'
                          : isCyberpunk
                          ? 'text-title-sm'
                          : isEditorial
                            ? 'text-[16px]'
                            : isCockpit
                              ? 'text-[18px]'
                              : isBotanical || isKyoto
                                ? 'text-title-sm'
                                : 'text-[19px]'
                      }`}
                      aria-hidden="true"
                    >
                      graphic_eq
                    </span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </header>

      <main
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className={`flex min-h-0 flex-1 flex-col ${
          isUtility ||
          (isSwiss &&
            (activeCard === 'checklist' ||
              activeCard === 'logs' ||
              activeCard === 'agenda' ||
              activeCard === 'notes' ||
              activeCard === 'chat'))
            ? 'px-0 pt-0'
            : isSwiss
              ? 'px-0 pt-1'
              : isCyberpunk
              ? 'px-gutter-md pt-gutter-md'
              : isCockpit
                ? 'px-gutter-md pt-gutter-md'
                : isNothing
                ? 'px-gutter-md pt-1'
                : theme.id === 'synth'
                  ? 'px-gutter-md pt-1'
                  : isKyoto
                    ? 'px-gutter-lg pt-gutter-md'
                    : isBotanical
                    ? 'px-gutter-lg pt-1'
                    : 'px-2.5 pt-1'
        }`}
      >
        {isEditorial && activeCard === 'checklist' && (
          <section className="mb-gutter-sm grid grid-cols-2 gap-gutter-sm">
            <div className="flex flex-col justify-between gap-2 rounded-lg border border-[#382F29] bg-[#221D1A] p-gutter-md">
              <span className="font-mono text-mono-xs uppercase text-[#A89B8E]">
                ACTIVE TASKS
              </span>
              <span className="font-display text-display-lg-mobile text-[#D4A373]">
                {String(activeInCurrentTag).padStart(2, '0')}
              </span>
            </div>
            <button
              type="button"
              onClick={cycleChecklistTag}
              aria-label={`Change task category, current ${checklistTag}`}
              className="flex flex-col justify-between gap-2 rounded-lg border border-[#382F29] bg-[#221D1A] p-gutter-md text-left transition-colors hover:bg-[#27211D]"
            >
              <span className="font-mono text-mono-xs uppercase text-[#A89B8E]">
                CATEGORY
              </span>
              <span className="font-display text-headline-md uppercase text-[#EFE7DE]">
                {checklistTag}
              </span>
            </button>
          </section>
        )}
        {showTelemetryBar && (
          <div className="mb-gutter-sm grid grid-cols-3 gap-gutter-xs">
            <button
              type="button"
              onClick={() => setActiveCard('checklist')}
              className="smoked-glass-subcard flex flex-col rounded-sm px-2.5 py-1.5 text-left"
            >
              <span className="font-mono text-[9px] uppercase tracking-widest text-dark-on-surface-variant">
                TASKS
              </span>
              <span className="font-mono text-title-sm font-bold text-dark-primary">
                {String(activeTasks).padStart(2, '0')}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveCard('agenda')}
              className="smoked-glass-subcard flex flex-col rounded-sm px-2.5 py-1.5 text-left"
            >
              <span className="font-mono text-[9px] uppercase tracking-widest text-dark-on-surface-variant">
                AGENDA
              </span>
              <span className="font-mono text-title-sm font-bold text-dark-secondary">
                {String(upcomingEvents).padStart(2, '0')}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveCard('logs')}
              className="smoked-glass-subcard flex flex-col rounded-sm px-2.5 py-1.5 text-left"
            >
              <span className="font-mono text-[9px] uppercase tracking-widest text-dark-on-surface-variant">
                LOGS
              </span>
              <span className="font-mono text-title-sm font-bold text-dark-tertiary">
                {String(data.notes.length).padStart(2, '0')}
              </span>
            </button>
          </div>
        )}
        {!hasApiKey && (
          <button
            type="button"
            onClick={onOpenConfig}
            className="mb-gutter-sm flex items-start gap-gutter-sm rounded-md border border-warning/40 bg-warning/10 p-gutter-sm text-left"
          >
            <span className="material-symbols-outlined text-title-sm text-warning" aria-hidden="true">
              key
            </span>
            <span className="flex-1 font-body text-body-sm text-dark-on-surface">
              Add your Gemini API key to enable Chat and Voice. Everything else already works offline.
            </span>
            <span className="material-symbols-outlined text-title-sm text-warning" aria-hidden="true">
              chevron_right
            </span>
          </button>
        )}

        {app.error && (
          <div className="mb-gutter-sm flex items-start gap-gutter-sm rounded-md border border-dark-error/40 bg-dark-error-container/20 p-gutter-sm">
            <span
              className="material-symbols-outlined text-title-sm text-dark-error"
              aria-hidden="true"
            >
              error
            </span>
            <p className="flex-1 font-body text-body-sm text-dark-on-error-container">{app.error}</p>
            <button
              type="button"
              aria-label="Dismiss error"
              onClick={() => app.setError(null)}
              className="text-dark-on-surface-variant"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        )}

        <div className={isNiagara ? 'flex min-h-0 flex-1 gap-gutter-sm' : 'flex min-h-0 flex-1 flex-col'}>
          <div className="flex min-h-0 flex-1 flex-col">
            {activeCard === null ? null : (
          <div key={activeCard} className="card-expand-anim flex flex-1 flex-col min-h-0">
            {activeCard === 'checklist' && (
              <ChecklistCardView
                items={data.checklist}
                tag={checklistTag}
                onTagChange={setChecklistTag}
                onAdd={app.addTask}
                onToggle={app.toggleTask}
                onDelete={app.deleteTask}
                onClearCompleted={app.clearCompleted}
                onClose={() => setActiveCard(null)}
              />
            )}
            {activeCard === 'agenda' && (
              <AgendaCardView
                events={data.agenda}
                onAdd={app.addEvent}
                onDelete={app.deleteEvent}
                onClose={() => setActiveCard(null)}
              />
            )}
            {activeCard === 'chat' && (
              <ChatCardView
                sessions={data.sessions}
                activeSessionId={activeChatSessionId}
                busy={app.busy}
                model={data.settings.textModel}
                hasApiKey={hasApiKey}
                onNewChat={() => app.newChat()}
                onDeleteChat={(sessionId) => app.deleteChat(sessionId)}
                onSwitchChat={(sessionId) => setActiveChatSessionId(sessionId)}
                onSend={(text) => void app.sendTextTurn(text)}
                onClear={() => app.clearChat()}
                onOpenConfig={onOpenConfig}
                onClose={() => setActiveCard(null)}
              />
            )}
            {activeCard === 'logs' && (
              <LogsCardView
                logs={data.notes}
                onAdd={app.addLog}
                onDelete={app.deleteLog}
                onClose={() => setActiveCard(null)}
              />
            )}
            {activeCard === 'notes' && (
              <NotesCardView
                notes={data.docNotes ?? []}
                onAdd={app.addDocNote}
                onUpdate={app.updateDocNote}
                onDelete={app.deleteDocNote}
                onClose={() => setActiveCard(null)}
              />
            )}
          </div>
            )}
          </div>
          {isNiagara && (
            <aside aria-label="Module tray" className="flex shrink-0 flex-col items-center justify-center gap-3 pr-0.5">
              {TRAY.map((item) => {
                const isActive = activeCard === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={item.label}
                    aria-expanded={isActive}
                    onClick={() => setActiveCard(item.id)}
                    className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                      isActive
                        ? 'bg-[#86EFAC]/15 text-[#86EFAC]'
                        : 'text-[#64748B] hover:text-[#F8FAFC]'
                    }`}
                  >
                    <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                      {item.icon}
                    </span>
                  </button>
                );
              })}
            </aside>
          )}
        </div>
      </main>

      {isNiagara ? (
        <button
          type="button"
          onClick={onOpenVoice}
          aria-label="Open Voice Mode"
          style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 1.5rem)' }}
          className="fixed right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#86EFAC] text-[#052E16] shadow-[0_8px_24px_rgba(134,239,172,0.3)] transition-transform active:scale-95"
        >
          <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
            graphic_eq
          </span>
        </button>
      ) : (
      <nav aria-label="Module tray" className={navWrapperClass} style={navWrapperStyle}>
        <div className={navInnerClass} style={navInnerStyle}>
          {TRAY.map((item) => {
            const isActive = activeCard === item.id;

            if (theme.id === 'terminal') {
              const fKey: Record<string, string> = {
                checklist: 'F1:TASK',
                logs: 'F2:LOGS',
                agenda: 'F3:PLAN',
                notes: 'F4:NOTE',
                chat: 'F5:CHAT'
              };
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={item.label}
                  aria-expanded={isActive}
                  onClick={() => setActiveCard(item.id)}
                  className={`py-1 font-mono text-[11px] uppercase transition-colors ${
                    isActive
                      ? 'bg-[#34D399] font-bold text-[#042F21]'
                      : 'text-[#34D399] hover:text-[#A7F3D0]'
                  }`}
                >
                  {fKey[item.id] ?? item.shortLabel}
                </button>
              );
            }

            if (theme.navItemStyle === 'block-fill') {
              const isCyber = theme.id === 'cyberpunk';
              if (isSwiss) {
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={item.label}
                    aria-expanded={isActive}
                    onClick={() => setActiveCard(item.id)}
                    className={`flex items-center justify-center py-3 transition-colors ${
                      isActive
                        ? 'bg-[#DC2626] text-white'
                        : 'bg-white text-[#0A0A0A] hover:bg-[#F5F5F5]'
                    }`}
                  >
                    <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                      {item.id === 'chat' ? 'chat_bubble_outline' : item.icon}
                    </span>
                  </button>
                );
              }
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={item.label}
                  aria-expanded={isActive}
                  onClick={() => setActiveCard(item.id)}
                  className={`flex flex-col items-center justify-center transition-colors ${
                    isCyber
                      ? `py-1.5 ${
                          isActive
                            ? 'bg-[#FF1E56]/20 text-[#FFAC41]'
                            : 'text-[#9D6B82] hover:text-[#FFAC41]'
                        }`
                      : `gap-0.5 py-2.5 ${
                          isActive
                            ? 'bg-dark-primary text-dark-on-primary'
                            : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                        }`
                  }`}
                >
                  <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                    {isCyber && item.id === 'chat' ? 'chat_bubble_outline' : item.icon}
                  </span>
                  {!isCyber && theme.showNavLabels && (
                    <span className="font-mono text-[10px] uppercase tracking-wider">
                      {item.shortLabel}
                    </span>
                  )}
                </button>
              );
            }

            if (theme.navItemStyle === 'top-bar') {
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={item.label}
                  aria-expanded={isActive}
                  onClick={() => setActiveCard(item.id)}
                  className={`flex flex-col items-center justify-center border-t-2 transition-colors ${
                    isCockpit ? 'py-1.5' : 'gap-0.5 py-2'
                  } ${
                    isActive
                      ? 'border-dark-primary text-dark-primary'
                      : isCockpit
                        ? 'border-transparent text-[#6B7280] hover:text-[#9CA3AF]'
                        : 'border-transparent text-dark-on-surface-variant hover:text-dark-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                    {isCockpit && item.id === 'chat' ? 'chat_bubble_outline' : item.icon}
                  </span>
                  {theme.showNavLabels && (
                    <span className="font-mono text-[10px] uppercase tracking-wider">
                      {item.shortLabel}
                    </span>
                  )}
                </button>
              );
            }

            if (theme.navItemStyle === 'm3-pill') {
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={item.label}
                  aria-expanded={isActive}
                  onClick={() => setActiveCard(item.id)}
                  className="flex flex-col items-center justify-center gap-1 py-2"
                >
                  <span
                    className={`flex items-center justify-center rounded-full px-4 py-1 transition-colors ${
                      isActive
                        ? 'bg-dark-primary-container text-dark-on-primary-container'
                        : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                    }`}
                  >
                    <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                      {item.icon}
                    </span>
                  </span>
                  {theme.showNavLabels && (
                    <span
                      className={`font-label text-[10px] ${
                        isActive ? 'font-semibold text-dark-primary' : 'text-dark-on-surface-variant'
                      }`}
                    >
                      {item.shortLabel}
                    </span>
                  )}
                </button>
              );
            }

            if (theme.navItemStyle === 'text-accent') {
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={item.label}
                  aria-expanded={isActive}
                  onClick={() => setActiveCard(item.id)}
                  className={`flex flex-col items-center justify-center gap-0.5 rounded-sm py-1.5 transition-colors ${
                    isActive
                      ? 'text-dark-primary'
                      : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                    {item.icon}
                  </span>
                  {theme.showNavLabels && (
                    <span className="font-mono text-[10px] tracking-wide">{item.shortLabel}</span>
                  )}
                  <span
                    className={`h-1 w-1 rounded-full transition-opacity ${
                      isActive ? 'bg-dark-primary opacity-100' : 'opacity-0'
                    }`}
                  />
                </button>
              );
            }

            const isTactile = theme.navItemStyle === 'tactile-key';
            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.label}
                aria-expanded={isActive}
                onClick={() => setActiveCard(item.id)}
                className="flex shrink-0 items-center justify-center"
              >
                <span
                  className={`flex items-center justify-center transition-transform duration-state-change ${
                    theme.id === 'synth'
                      ? 'h-10 w-10 rounded-full'
                      : isKyoto
                        ? 'h-10 w-10 rounded-full'
                        : isBotanical
                        ? 'h-10 w-10 rounded-full'
                        : isTactile
                          ? 'h-10 w-10 rounded-sm'
                          : isNothing
                            ? 'h-10 w-10 rounded-full'
                            : isEditorial
                              ? 'h-10 w-10 rounded-full'
                              : 'h-11 w-11 rounded-full'
                  } ${
                    theme.id === 'synth'
                      ? isActive
                        ? 'te-key-orange bg-[#FF5500] text-white'
                        : 'te-key bg-[#F5F4F0] text-[#4A4A45] hover:text-[#1C1C1A]'
                      : isKyoto
                        ? isActive
                          ? 'bg-[#84A96C] text-[#141613]'
                          : 'bg-transparent text-[#8B877E] hover:text-[#EAE6DF]'
                        : isBotanical
                        ? isActive
                          ? 'bg-[#6B8F71] text-white'
                          : 'text-[#A7BDB0] hover:text-white'
                        : isNothing
                      ? isActive
                        ? 'bg-[#F4F4F0] text-[#0D0D0F]'
                        : 'text-[#A1A1AA]'
                      : isEditorial
                        ? isActive
                          ? 'bg-[#D4A373] text-[#161311]'
                          : 'text-[#A89B8E] hover:text-[#EFE7DE]'
                        : isActive
                          ? theme.id === 'orbital' || theme.id === 'spatial' || isTactile
                            ? 'tray-glass-active -translate-y-0.5 text-dark-primary'
                            : 'bg-dark-primary text-dark-on-primary -translate-y-0.5'
                          : 'tray-glass-idle text-dark-on-surface-variant hover:text-dark-on-surface'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined ${
                      isNothing || theme.id === 'synth' || isBotanical || isKyoto
                        ? 'text-title-sm'
                        : 'text-headline-md'
                    }`}
                    aria-hidden="true"
                  >
                    {theme.id === 'synth' && item.id === 'chat'
                      ? 'chat_bubble_outline'
                      : isBotanical && item.id === 'chat'
                        ? 'chat_bubble_outline'
                        : isKyoto && item.id === 'chat'
                          ? 'chat_bubble_outline'
                          : item.icon}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </nav>
      )}
    </div>
  );
}
