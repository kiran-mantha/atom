import { useEffect, useRef, useState } from 'react';
import type { ChatMessage, ChatSession } from '../../lib/types';
import { CardShell } from './CardShell';

function formatClock(timestamp: string): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatSessionDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

interface ChatCardViewProps {
  sessions: ChatSession[];
  activeSessionId: string | null;
  busy: boolean;
  model: string;
  hasApiKey: boolean;
  onNewChat: () => string | void;
  onDeleteChat: (sessionId: string) => void;
  onSwitchChat: (sessionId: string | null) => void;
  onSend: (text: string) => void;
  onClear: () => void;
  onOpenConfig: () => void;
  onClose: () => void;
}

export function ChatCardView({
  sessions,
  activeSessionId,
  busy,
  model,
  hasApiKey,
  onNewChat,
  onDeleteChat,
  onSwitchChat,
  onSend,
  onClear,
  onOpenConfig,
  onClose
}: ChatCardViewProps) {
  const [draft, setDraft] = useState('');
  const [cockpitSessionId, setCockpitSessionId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const isCockpit =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'cockpit';
  const isSynth =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'synth';
  const isBotanical =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'botanical';
  const isCyberpunk =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'cyberpunk';
  const isSwiss =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'swiss';
  const isKyoto =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'kyoto';
  const swissModel = hasApiKey
    ? model
        .replace(/^gemini-/i, '')
        .replace(/-lite$/i, '')
        .toUpperCase()
    : 'NO KEY';
  const effectiveSessionId =
    activeSessionId ??
    (isCockpit || isSynth || isCyberpunk || isKyoto ? cockpitSessionId : null);
  const activeSession = sessions.find((s) => s.id === effectiveSessionId);
  const messages = activeSession?.messages ?? [];

  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    const raf = requestAnimationFrame(() => {
      node.scrollTop = node.scrollHeight;
    });
    return () => cancelAnimationFrame(raf);
  }, [messages.length, busy, effectiveSessionId]);

  const isUtility =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'utility';
  const isNiagara =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'niagara';
  const isNothing =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'nothing';
  const isBrutalist =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'brutalist';
  const isSpatial =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'spatial';
  const isTerminal =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'terminal';
  const isEink =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'eink';
  const isMaterial =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'material';
  const isEditorial =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'editorial';

  const submit = () => {
    const value = draft.trim();
    if (!value || busy) return;
    onSend(value);
    setDraft('');
  };

  const startCockpitChat = () => {
    const created = onNewChat();
    if (typeof created === 'string' && created) setCockpitSessionId(created);
    return typeof created === 'string' ? created : null;
  };

  const goToList = () => {
    setCockpitSessionId(null);
    onSwitchChat(null);
  };

  // Session list view (Gemini-style sidebar)
  if (!effectiveSessionId) {
    return (
      <CardShell
        icon="chat_bubble"
        title={isCockpit ? 'Atom Comms' : 'Atom Chat'}
        subtitle={
          isCockpit
            ? hasApiKey
              ? model.toUpperCase()
              : 'NO API KEY SET'
            : isCyberpunk
              ? hasApiKey
                ? model.toUpperCase()
                : 'NO API KEY SET'
              : isKyoto
                ? hasApiKey
                  ? model.toLowerCase()
                  : 'no api key set'
                : hasApiKey
                  ? model
                  : 'No API key set'
        }
        kyotoCard={isKyoto}
        minimalEditorial={isEditorial}
        minimalEditorialSubtitle={isEditorial}
        minimalCockpit={isCockpit}
        minimalCockpitSubtitle={isCockpit}
        minimalCockpitSubtitleClassName={isCockpit ? 'text-[#10B981]' : undefined}
        minimalBotanical={isBotanical}
        minimalBotanicalSubtitle={isBotanical}
        minimalCyberpunkSubtitle={isCyberpunk}
        minimalCyberpunkSubtitleClassName={isCyberpunk ? 'text-[#FF1E56]' : undefined}
        swissFlush={isSwiss}
        swissEyebrow="05 / CHAT"
        swissStatLabel="MODEL"
        swissStatValue={swissModel}
        swissStatValueClassName="font-mono text-[11px] font-bold text-[#0A0A0A]"
        headerRight={
          isKyoto && hasApiKey ? (
            <button
              type="button"
              onClick={startCockpitChat}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-[6px] bg-[#84A96C] px-3.5 py-2 font-body text-body-sm font-medium text-[#141613] transition-colors hover:bg-[#93B87B]"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                add
              </span>
              <span>New chat</span>
            </button>
          ) : isCyberpunk && hasApiKey ? (
            <button
              type="button"
              onClick={startCockpitChat}
              className="inline-flex shrink-0 items-center gap-1 bg-[#FFAC41] px-3 py-1.5 font-mono text-[11px] font-bold text-[#09060A] transition-colors hover:bg-[#FFC46B]"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                add
              </span>
              <span>NEW CHAT</span>
            </button>
          ) : isBotanical && hasApiKey ? (
            <button
              type="button"
              onClick={onNewChat}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#2F4F3E] px-3.5 py-2 font-body text-body-sm font-medium text-[#F3F4EE] transition-colors hover:bg-[#254031]"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                add
              </span>
              <span>New chat</span>
            </button>
          ) : isSynth && hasApiKey ? (
            <button
              type="button"
              onClick={startCockpitChat}
              className="inline-flex shrink-0 items-center gap-1 rounded-sm bg-[#FF5500] px-3 py-1.5 font-mono text-[11px] font-bold text-white transition-colors hover:bg-[#E64D00]"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                add
              </span>
              <span>NEW</span>
            </button>
          ) : isCockpit && hasApiKey ? (
            <button
              type="button"
              onClick={startCockpitChat}
              className="inline-flex shrink-0 items-center gap-1 rounded-none bg-[#F59E0B] px-3 py-1.5 font-mono text-[11px] font-bold text-[#0B0E0D] transition-colors hover:bg-[#D98E0A]"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                add
              </span>
              <span>NEW CHAT</span>
            </button>
          ) : isSpatial && hasApiKey ? (
            <button
              type="button"
              onClick={onNewChat}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#C084FC] px-3.5 py-2 font-body text-body-sm font-medium text-[#1E0B36] transition-opacity hover:opacity-90"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                add
              </span>
              <span>New chat</span>
            </button>
          ) : isEditorial && hasApiKey ? (
            <button
              type="button"
              onClick={onNewChat}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[#D4A373] px-3.5 py-2 font-body text-body-sm font-medium text-[#161311] transition-colors hover:bg-[#E0B184]"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                add
              </span>
              <span>New chat</span>
            </button>
          ) : undefined
        }
        onClose={onClose}
      >
        {!hasApiKey ? (
          <div
            className={
              isKyoto
                ? 'flex flex-col gap-gutter-sm rounded-[6px] border border-[#2F352C] bg-[#212520] p-gutter-md'
                : isCyberpunk
                ? 'flex flex-col gap-gutter-sm border border-[#FF1E56]/30 bg-[#1A0D18] p-gutter-md'
                : isSwiss
                ? 'flex flex-col gap-gutter-sm border-b border-[#0A0A0A] p-gutter-md'
                : isBotanical
                ? 'flex flex-col gap-gutter-sm rounded-[16px] border border-[#DCE2D6] bg-[#F3F4EE] p-gutter-md'
                : isSynth
                ? 'te-key flex flex-col gap-gutter-sm rounded-sm border border-[#C5C1B8] bg-[#F5F4F0] p-gutter-md'
                : 'smoked-glass-subcard flex flex-col gap-gutter-sm rounded-sm p-gutter-md'
            }
          >
            <p
              className={
                isKyoto
                  ? 'font-body text-body-sm text-[#B9B4AA]'
                  : isCyberpunk
                  ? 'font-body text-body-sm text-white'
                  : isSwiss
                  ? 'font-body text-body-sm text-[#525252]'
                  : isBotanical
                  ? 'font-body text-body-sm text-[#1E2D24]'
                  : isSynth
                  ? 'font-body text-body-sm text-[#1C1C1A]'
                  : 'font-body text-body-sm text-dark-on-surface'
              }
            >
              Add your Gemini API key to talk to ATOM. The key and the whole conversation stay on this
              phone - nothing is sent to an ATOM server.
            </p>
            <button
              type="button"
              onClick={onOpenConfig}
              className={
                isKyoto
                  ? 'self-start rounded-[6px] bg-[#84A96C] px-4 py-2 font-body text-body-sm font-medium text-[#141613] transition-colors hover:bg-[#93B87B]'
                  : isCyberpunk
                  ? 'bg-[#FFAC41] px-4 py-2 font-mono text-[11px] font-bold uppercase text-[#09060A] transition-colors hover:bg-[#FFC46B]'
                  : isSwiss
                  ? 'self-start bg-[#0A0A0A] px-4 py-2 font-mono text-[11px] uppercase text-white transition-colors hover:bg-[#171717]'
                  : isBotanical
                  ? 'rounded-full bg-[#2F4F3E] px-4 py-2 font-body text-body-sm font-medium text-[#F3F4EE] transition-colors hover:bg-[#254031]'
                  : isSynth
                  ? 'te-key-orange rounded-sm bg-[#FF5500] px-4 py-2 font-mono text-[11px] font-bold uppercase text-white'
                  : isNothing
                  ? 'rounded-xl border border-[#D71921]/40 bg-[#2A1214] px-4 py-2 font-mono text-label-sm font-bold text-[#D71921] uppercase transition-colors hover:bg-[#D71921]/20'
                  : 'glass-btn rounded-sm px-gutter-md py-2.5 font-label text-label-lg font-semibold text-dark-primary'
              }
            >
              Open Configuration
            </button>
          </div>
        ) : (
          <>
            {!isSpatial && !isEditorial && !isCockpit && !isSynth && !isBotanical && !isCyberpunk && !isKyoto && (
              <div
                className={
                  isSwiss
                    ? 'border-b border-[#0A0A0A] px-gutter-md py-3'
                    : isTerminal
                    ? 'flex items-center'
                    : isUtility
                      ? '-mx-gutter-md -mt-gutter-md flex items-center gap-gutter-sm border-b border-[#2B3129] bg-[#141713] p-gutter-md'
                      : isNiagara
                        ? 'flex items-center gap-gutter-sm border-b border-white/10 pb-gutter-sm'
                        : isNothing
                          ? '-mx-gutter-md -mt-gutter-md flex items-center gap-gutter-sm border-b border-dashed border-white/[0.15] bg-[#161618] p-gutter-md'
                          : 'flex items-center gap-gutter-sm border-b border-dark-outline-variant/60 pb-gutter-sm'
                }
              >
                <button
                  type="button"
                  onClick={onNewChat}
                  className={
                    isSwiss
                      ? 'inline-flex items-center gap-1.5 bg-[#0A0A0A] px-4 py-2 font-mono text-[11px] uppercase text-white transition-colors hover:bg-[#171717]'
                      : isTerminal
                      ? 'bg-[#34D399] px-3 py-1.5 font-mono text-[11px] font-bold text-[#042F21] transition-opacity hover:opacity-90'
                      : isEink
                        ? 'rounded-xl border border-[#C6BEB0] bg-[#E7E1D4] px-4 py-2 font-body text-[13px] font-medium text-[#1C1917]'
                        : isUtility
                          ? 'rounded-none border border-[#84CC16] bg-[#252D20] px-4 py-2 font-mono text-label-sm font-bold text-[#A3E635]'
                          : isNiagara
                            ? 'rounded-lg border border-[#86EFAC]/40 bg-[#0F1E16] px-4 py-2 font-body text-body-sm font-medium text-[#86EFAC]'
                            : isNothing
                              ? 'w-full rounded-xl bg-[#27272A] border border-white/15 px-4 py-3 flex items-center justify-center gap-2 font-hw text-[12px] text-[#F4F4F0]'
                              : isBrutalist
                                ? 'rounded-md border-2 border-[#111111] bg-[#D9F99D] px-4 py-2 font-body text-[13px] font-bold text-[#111111] shadow-[2px_2px_0_#111111]'
                                : 'glass-btn rounded-sm px-gutter-md py-2 font-label text-label-sm font-semibold text-dark-primary'
                  }
                >
                  {isTerminal ? (
                    '+ NEW_SESSION'
                  ) : isBrutalist || isNothing || isSwiss ? (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        add
                      </span>
                      <span>New chat</span>
                    </span>
                  ) : (
                    <span>New chat</span>
                  )}
                </button>
              </div>
            )}

            <div
              className={`no-scrollbar flex flex-1 min-h-0 flex-col overflow-y-auto ${
                isKyoto
                  ? 'gap-2'
                  : isSwiss
                  ? 'divide-y divide-[#0A0A0A]'
                  : isEink
                  ? 'divide-y divide-[#D6CFC2]'
                  : isCockpit
                  ? 'gap-gutter-xs'
                  : 'gap-gutter-xs'
              }`}
            >
              {sessions.length === 0 &&
                (isKyoto ? (
                  <div className="flex flex-1 min-h-[210px] flex-col items-center justify-center gap-3 px-4 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#2F352C] bg-[#212520] text-[#84A96C]">
                      <span
                        className="material-symbols-outlined text-title-md"
                        aria-hidden="true"
                      >
                        chat_bubble_outline
                      </span>
                    </div>
                    <p className="max-w-[240px] font-body text-body-sm text-[#8B877E]">
                      No chats yet. Tap &quot;New chat&quot; to start a conversation.
                    </p>
                  </div>
                ) : isSwiss ? (
                  <div className="flex flex-1 min-h-[210px] flex-col items-center justify-center gap-3 px-6 text-center">
                    <div className="flex h-12 w-12 items-center justify-center border border-[#0A0A0A] text-[#DC2626]">
                      <span
                        className="material-symbols-outlined text-title-md"
                        aria-hidden="true"
                      >
                        chat_bubble_outline
                      </span>
                    </div>
                    <p className="max-w-[240px] font-body text-body-sm text-[#525252]">
                      No chats yet. Tap &quot;New chat&quot; to start a conversation.
                    </p>
                  </div>
                ) : isCyberpunk ? (
                  <div className="flex flex-1 min-h-[210px] flex-col items-center justify-center gap-3 border border-dashed border-[#FF1E56]/30 bg-[#09060A] px-4 text-center">
                    <span
                      className="material-symbols-outlined text-title-md text-[#FF1E56]"
                      aria-hidden="true"
                    >
                      chat_bubble_outline
                    </span>
                    <p className="max-w-[240px] font-mono text-body-sm text-[#9D6B82]">
                      No chats yet. Tap NEW CHAT to start a conversation.
                    </p>
                  </div>
                ) : isBotanical ? (
                  <div className="flex flex-1 min-h-[210px] flex-col items-center justify-center gap-3 px-4 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#DDE6DA] text-[#2F4F3E]">
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        chat_bubble_outline
                      </span>
                    </div>
                    <p className="max-w-[240px] font-body text-body-sm text-[#4E6B58]">
                      No chats yet. Tap &quot;New chat&quot; to start a conversation.
                    </p>
                  </div>
                ) : isSynth ? (
                  <div className="flex flex-1 min-h-[210px] flex-col items-center justify-center gap-3 rounded-md border border-[#C5C1B8] bg-[#F5F4F0] px-4 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#C5C1B8] bg-[#DCD9D2] text-[#1C1C1A]">
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        chat_bubble_outline
                      </span>
                    </div>
                    <p className="max-w-[240px] font-mono text-body-sm text-[#52524D]">
                      No chats yet. Tap NEW to start a conversation.
                    </p>
                  </div>
                ) : isCockpit ? (
                  <div className="flex flex-1 min-h-[210px] flex-col items-center justify-center gap-3 rounded-none border border-dashed border-[#232A27] bg-[#0B0E0D] px-4 text-center">
                    <span
                      className="material-symbols-outlined text-title-md text-[#F59E0B]"
                      aria-hidden="true"
                    >
                      chat_bubble_outline
                    </span>
                    <p className="max-w-[240px] font-mono text-body-sm text-[#9CA3AF]">
                      No chats yet. Tap NEW CHAT to start a conversation.
                    </p>
                  </div>
                ) : isBrutalist ? (
                  <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#111111] bg-[#ECFCCB]">
                      <span
                        className="material-symbols-outlined text-title-md text-[#111111]"
                        aria-hidden="true"
                      >
                        chat_bubble_outline
                      </span>
                    </div>
                    <p className="max-w-[240px] font-body text-body-sm text-[#52525B]">
                      No chats yet. Tap "New chat" to start a conversation.
                    </p>
                  </div>
                ) : isSpatial ? (
                  <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#C084FC]/40 bg-[#C084FC]/15 text-[#E9D5FF]">
                      <span
                        className="material-symbols-outlined text-title-md"
                        aria-hidden="true"
                      >
                        chat_bubble_outline
                      </span>
                    </div>
                    <p className="max-w-[240px] font-body text-body-sm text-[#C4B5FD]">
                      No chats yet. Tap "New chat" to start a conversation.
                    </p>
                  </div>
                ) : isTerminal ? (
                  <div className="flex flex-1 flex-col items-center justify-center gap-2 border border-dashed border-[#10B981]/25 bg-[#030604] px-4 text-center">
                    <span className="font-mono text-title-sm font-bold text-[#34D399]">
                      [NO_ACTIVE_THREAD]
                    </span>
                    <p className="max-w-[260px] font-mono text-[11px] text-[#34D399]/80">
                      Tap + NEW_SESSION or enter a prompt below to start.
                    </p>
                  </div>
                ) : isEditorial ? (
                  <div className="flex flex-1 min-h-[210px] flex-col items-center justify-center gap-3 px-4 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#382F29] bg-[#26201C] text-[#D4A373]">
                      <span
                        className="material-symbols-outlined text-title-md"
                        aria-hidden="true"
                      >
                        chat_bubble_outline
                      </span>
                    </div>
                    <p className="max-w-[240px] font-body text-body-sm text-[#A89B8E]">
                      No chats yet. Tap "New chat" to start a conversation.
                    </p>
                  </div>
                ) : (
                  <p className={
                    isNothing
                      ? 'py-gutter-lg text-center font-hw text-[11px] text-[#A1A1AA] max-w-[240px] leading-relaxed'
                      : 'py-gutter-lg text-center font-body text-body-sm text-dark-on-surface-variant'
                  }>
                    No chats yet. Tap "New chat" to start a conversation.
                  </p>
                ))}
              {sessions.map((session, idx) => (
                <button
                  key={session.id}
                  type="button"
                  onClick={() => onSwitchChat(session.id)}
                  className={
                    isKyoto
                      ? 'flex items-center justify-between gap-3 rounded-[6px] border border-[#2F352C] bg-[#212520] p-3 text-left transition-colors hover:border-[#84A96C]/60'
                      : isSwiss
                      ? 'flex items-center justify-between gap-3 px-gutter-md py-4 text-left'
                      : isCyberpunk
                      ? `flex items-center justify-between gap-3 border-l-4 bg-[#1A0D18] p-3 text-left transition-colors ${
                          idx % 2 === 0 ? 'border-[#FF1E56]' : 'border-[#FFAC41]'
                        }`
                      : isBotanical
                      ? 'flex items-center justify-between gap-3 rounded-[16px] bg-[#F3F4EE] p-3.5 text-left transition-colors hover:bg-[#EDF1E9]'
                      : isSynth
                      ? 'te-key flex items-center justify-between gap-3 rounded-sm border border-[#C5C1B8] bg-[#F5F4F0] p-3 text-left transition-colors hover:border-[#FF5500]'
                      : isCockpit
                      ? 'flex items-center justify-between gap-3 rounded-none border-l-2 border-[#F59E0B] bg-[#161D1A] p-3 text-left transition-colors hover:border-[#FBBF24]'
                      : isNothing
                      ? 'flex items-center justify-between gap-gutter-sm rounded-xl border border-white/[0.10] bg-[#1E1E22] px-3.5 py-3 text-left transition-colors hover:bg-[#27272A]/50'
                      : isEink
                      ? 'flex items-center justify-between gap-gutter-sm rounded-none p-gutter-sm text-left transition-colors hover:bg-[#EFE9DC]'
                      : 'flex items-center justify-between gap-gutter-sm rounded-sm p-gutter-sm text-left transition-colors hover:bg-dark-surface-container-high'
                  }
                >
                  <div className="min-w-0 flex-1">
                    <p className={
                      isKyoto
                        ? 'truncate font-body text-body-md text-[#EAE6DF]'
                        : isSwiss
                        ? 'truncate font-body text-body-md font-medium text-[#0A0A0A]'
                        : isCyberpunk
                        ? 'truncate font-headline text-body-md font-semibold text-white'
                        : isBotanical
                        ? 'truncate font-body text-body-md text-[#1E2D24]'
                        : isSynth
                        ? 'truncate font-body text-body-md font-medium text-[#1C1C1A]'
                        : isCockpit
                        ? 'truncate font-body text-body-sm text-[#E5E7EB]'
                        : isNothing
                        ? 'font-hw text-[11px] text-[#F4F4F0] truncate'
                        : 'font-body text-body-sm text-dark-on-surface truncate'
                    }>
                      {session.title}
                    </p>
                    <span
                      className={`font-mono uppercase ${
                        isKyoto
                          ? 'text-mono-xs text-[#84A96C]'
                          : isSwiss
                          ? `text-[10px] ${idx % 2 === 0 ? 'text-[#DC2626]' : 'text-[#525252]'}`
                          : isCyberpunk
                          ? `text-[11px] ${idx % 2 === 0 ? 'text-[#FFAC41]' : 'text-[#FF1E56]'}`
                          : isBotanical
                          ? 'text-mono-xs text-[#4E6B58]'
                          : isSynth
                          ? `text-[10px] font-bold ${
                              idx % 2 === 0 ? 'text-[#FF5500]' : 'text-[#1C1C1A]'
                            }`
                          : isCockpit
                            ? 'text-[10px] text-[#6B7280]'
                            : 'text-mono-xs text-dark-on-surface-variant'
                      }`}
                    >
                      {formatSessionDate(session.updatedAt)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteChat(session.id);
                    }}
                    aria-label={`Delete ${session.title}`}
                    className={
                      isKyoto
                        ? 'flex h-7 w-7 items-center justify-center rounded-[6px] text-[#8B877E] transition-colors hover:bg-[#2A2F28] hover:text-[#D96B43]'
                        : isSwiss
                        ? 'flex h-6 w-6 items-center justify-center text-[#525252] hover:text-[#DC2626]'
                        : isCyberpunk
                        ? 'flex h-6 w-6 items-center justify-center text-[#9D6B82] hover:text-[#FF1E56]'
                        : isBotanical
                        ? 'flex h-6 w-6 items-center justify-center rounded-full text-[#7D9183] hover:text-[#B91C1C]'
                        : isSynth
                        ? 'flex h-6 w-6 items-center justify-center rounded-sm text-[#8C8980] hover:text-[#DC2626]'
                        : isCockpit
                        ? 'flex h-6 w-6 items-center justify-center rounded-none text-[#6B7280] hover:text-[#EF4444]'
                        : isNothing
                        ? 'flex h-6 w-6 items-center justify-center rounded text-[#D71921]/50 hover:text-[#D71921]'
                        : 'flex h-6 w-6 items-center justify-center rounded text-dark-on-surface-variant hover:text-dark-error'
                    }
                  >
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      delete
                    </span>
                  </button>
                </button>
              ))}
            </div>

            {sessions.length > 0 && (
              <p
                className={`mt-gutter-sm text-center font-mono uppercase ${
                  isKyoto
                    ? 'text-mono-xs text-[#8B877E]'
                    : isSwiss
                    ? 'py-gutter-sm text-[10px] text-[#525252]'
                    : isCyberpunk
                    ? 'text-[10px] text-[#9D6B82]'
                    : isBotanical
                    ? 'text-mono-xs text-[#6B8F71]'
                    : isSynth
                    ? 'text-[10px] text-[#787670]'
                    : isCockpit
                    ? 'text-[10px] text-[#6B7280]'
                    : 'text-mono-xs text-dark-on-surface-variant'
                }`}
              >
                Tap a chat to open it
              </p>
            )}

          </>
        )}
      </CardShell>
    );
  }

  // Active chat view
  return (
    <CardShell
      icon="chat_bubble"
      title={activeSession?.title ?? 'Chat'}
      subtitle={
        isCockpit
          ? hasApiKey
            ? model.toUpperCase()
            : 'NO API KEY SET'
          : isCyberpunk
            ? hasApiKey
              ? model.toUpperCase()
              : 'NO API KEY SET'
            : isKyoto
              ? hasApiKey
                ? model.toLowerCase()
                : 'no api key set'
              : hasApiKey
                ? model
                : 'No API key set'
      }
      kyotoCard={isKyoto}
      minimalEditorial={isEditorial}
      minimalEditorialSubtitle={isEditorial}
      minimalCockpit={isCockpit}
      minimalCockpitSubtitle={isCockpit}
      minimalCockpitSubtitleClassName={isCockpit ? 'text-[#10B981]' : undefined}
      minimalBotanical={isBotanical}
      minimalBotanicalSubtitle={isBotanical}
      minimalCyberpunkSubtitle={isCyberpunk}
      minimalCyberpunkSubtitleClassName={isCyberpunk ? 'text-[#FF1E56]' : undefined}
      swissFlush={isSwiss}
      swissEyebrow="05 / CHAT"
      swissStatLabel="MODEL"
      swissStatValue={swissModel}
      swissStatValueClassName="font-mono text-[11px] font-bold text-[#0A0A0A]"
      headerRight={
        <button
          type="button"
          onClick={() =>
            isCockpit || isCyberpunk || isKyoto ? goToList() : onSwitchChat(null)
          }
          aria-label="Back to all chats"
          className={
            isKyoto
              ? 'inline-flex shrink-0 items-center gap-1.5 rounded-[6px] border border-[#2F352C] bg-[#141613] px-3 py-1.5 font-mono text-[11px] text-[#B9B4AA] transition-colors hover:text-[#EAE6DF]'
              : isSwiss
              ? 'inline-flex shrink-0 items-center gap-1 bg-[#0A0A0A] px-2.5 py-1.5 font-mono text-[10px] uppercase text-white transition-colors hover:bg-[#171717]'
              : isCyberpunk
              ? 'inline-flex shrink-0 items-center gap-1 border border-[#FF1E56]/40 bg-[#09060A] px-2.5 py-1.5 font-mono text-[10px] uppercase text-[#FFAC41] transition-colors hover:border-[#FFAC41]'
              : isBotanical
              ? 'inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#2F4F3E] px-3.5 py-2 font-body text-body-sm font-medium text-[#F3F4EE] transition-colors hover:bg-[#254031]'
              : isSynth
              ? 'inline-flex shrink-0 items-center gap-1 rounded-sm bg-[#FF5500] px-3 py-1.5 font-mono text-[11px] font-bold uppercase text-white transition-colors hover:bg-[#E64D00]'
              : isCockpit
              ? 'inline-flex shrink-0 items-center gap-1 rounded-none border border-[#232A27] bg-[#161D1A] px-2.5 py-1.5 font-mono text-[10px] uppercase text-[#F59E0B] transition-colors hover:border-[#F59E0B]/60 hover:text-[#FBBF24]'
              : isTerminal
              ? 'inline-flex shrink-0 items-center gap-1 border border-[#10B981]/40 bg-[#030604] px-2 py-0.5 font-mono text-[11px] uppercase text-[#34D399] transition-colors hover:border-[#34D399]'
              : isEink
                ? 'inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#C6BEB0] bg-[#E7E1D4] px-3 py-1 font-body text-[12px] font-medium text-[#1C1917]'
                : isEditorial
                  ? 'inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[#D4A373] px-3.5 py-2 font-body text-body-sm font-medium text-[#161311] transition-colors hover:bg-[#E0B184]'
                  : 'inline-flex shrink-0 items-center gap-1 rounded-full border border-dark-outline-variant/60 px-2.5 py-1 font-mono text-label-sm text-dark-on-surface-variant transition-colors hover:text-dark-on-surface'
          }
        >
          <span
            className={`material-symbols-outlined text-[16px] ${
              isKyoto
                ? 'text-[#84A96C]'
                : isCyberpunk
                  ? 'text-[#FFAC41]'
                  : isCockpit
                    ? 'text-[#F59E0B]'
                    : ''
            }`}
            aria-hidden="true"
          >
            arrow_back
          </span>
          <span>Chats</span>
        </button>
      }
      onClose={isCockpit || isCyberpunk || isKyoto ? goToList : () => onSwitchChat(null)}
    >
      {isSwiss && (
        <div className="border-b border-[#0A0A0A] px-gutter-md py-3">
          <button
            type="button"
            onClick={() => onSwitchChat(null)}
            aria-label="Back to all chats"
            className="inline-flex items-center gap-1.5 bg-[#0A0A0A] px-4 py-2 font-mono text-[11px] uppercase text-white transition-colors hover:bg-[#171717]"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              arrow_back
            </span>
            <span>Chats</span>
          </button>
        </div>
      )}
      {!hasApiKey ? (
        <div
          className={
            isKyoto
              ? 'flex flex-col gap-gutter-sm rounded-[6px] border border-[#2F352C] bg-[#212520] p-gutter-md'
              : isCyberpunk
              ? 'flex flex-col gap-gutter-sm border border-[#FF1E56]/30 bg-[#1A0D18] p-gutter-md'
              : isSwiss
              ? 'flex flex-col gap-gutter-sm border-b border-[#0A0A0A] p-gutter-md'
              : isBotanical
              ? 'flex flex-col gap-gutter-sm rounded-[16px] border border-[#DCE2D6] bg-[#F3F4EE] p-gutter-md'
              : isSynth
              ? 'te-key flex flex-col gap-gutter-sm rounded-sm border border-[#C5C1B8] bg-[#F5F4F0] p-gutter-md'
              : 'smoked-glass-subcard flex flex-col gap-gutter-sm rounded-sm p-gutter-md'
          }
        >
          <p
            className={
              isKyoto
                ? 'font-body text-body-sm text-[#B9B4AA]'
                : isCyberpunk
                ? 'font-body text-body-sm text-white'
                : isSwiss
                ? 'font-body text-body-sm text-[#525252]'
                : isBotanical
                ? 'font-body text-body-sm text-[#1E2D24]'
                : isSynth
                ? 'font-body text-body-sm text-[#1C1C1A]'
                : 'font-body text-body-sm text-dark-on-surface'
            }
          >
            Add your Gemini API key to talk to ATOM. The key and the whole conversation stay on this
            phone - nothing is sent to an ATOM server.
          </p>
          <button
            type="button"
            onClick={onOpenConfig}
            className={
              isKyoto
                ? 'self-start rounded-[6px] bg-[#84A96C] px-4 py-2 font-body text-body-sm font-medium text-[#141613] transition-colors hover:bg-[#93B87B]'
                : isCyberpunk
                  ? 'bg-[#FFAC41] px-4 py-2 font-mono text-[11px] font-bold uppercase text-[#09060A] transition-colors hover:bg-[#FFC46B]'
                : isSwiss
                ? 'self-start bg-[#0A0A0A] px-4 py-2 font-mono text-[11px] uppercase text-white transition-colors hover:bg-[#171717]'
                : isBotanical
                ? 'rounded-full bg-[#2F4F3E] px-4 py-2 font-body text-body-sm font-medium text-[#F3F4EE] transition-colors hover:bg-[#254031]'
                : isSynth
                ? 'te-key-orange rounded-sm bg-[#FF5500] px-4 py-2 font-mono text-[11px] font-bold uppercase text-white'
                : isNothing
                ? 'rounded-xl border border-[#D71921]/40 bg-[#2A1214] px-4 py-2 font-mono text-label-sm font-bold text-[#D71921] uppercase transition-colors hover:bg-[#D71921]/20'
                : 'rounded-sm bg-dark-primary-container py-2.5 font-label text-label-lg font-semibold text-dark-on-primary-container'
            }
          >
            Open Configuration
          </button>
        </div>
      ) : (
        <>
          <div
            ref={scrollRef}
            className={`no-scrollbar flex flex-1 min-h-0 flex-col overflow-y-auto ${
              isKyoto
                ? 'gap-3'
                : isSwiss
                  ? 'divide-y divide-[#0A0A0A] px-gutter-md'
                  : 'gap-gutter-sm'
            }`}
          >
            {messages.length === 0 && (
              <div className={
                isKyoto
                  ? 'flex flex-col items-start gap-gutter-sm self-start rounded-[6px] border border-[#2F352C] bg-[#212520] p-gutter-md'
                  : isSwiss
                  ? 'flex flex-col gap-1 py-gutter-md'
                  : isCyberpunk
                  ? 'self-start border border-[#FF1E56]/30 bg-[#1A0D18] p-gutter-md'
                  : isBotanical
                  ? 'self-start rounded-[16px] border border-[#DCE2D6] bg-[#F3F4EE] p-gutter-md'
                  : isSynth
                  ? 'te-key self-start rounded-sm border border-[#C5C1B8] bg-[#F5F4F0] p-gutter-md'
                  : isNothing
                  ? 'flex flex-col items-start gap-gutter-sm rounded-xl border border-white/[0.15] bg-[#161618] px-gutter-md py-gutter-md self-start'
                  : 'smoked-glass-subcard self-start rounded-sm p-gutter-md'
              }>
                <span className={
                  isKyoto
                    ? 'mb-1 block font-mono text-label-sm uppercase text-[#84A96C]'
                    : isSwiss
                    ? 'mb-1 block font-mono text-[10px] uppercase text-[#DC2626]'
                    : isCyberpunk
                    ? 'mb-1 block font-mono text-[11px] font-bold uppercase text-[#FF1E56]'
                    : isBotanical
                    ? 'mb-1 block font-mono text-mono-xs uppercase text-[#6B8F71]'
                    : isSynth
                    ? 'mb-1 block font-mono text-[10px] font-bold uppercase text-[#FF5500]'
                    : isNothing
                    ? 'mb-1 block font-mono text-label-sm uppercase text-[#D71921]'
                    : 'mb-1 block font-mono text-label-sm uppercase text-dark-primary'
                }>
                  ATOM
                </span>
                <p className={
                  isKyoto
                    ? 'font-body text-body-sm text-[#EAE6DF]'
                    : isSwiss
                    ? 'font-body text-body-sm text-[#0A0A0A]'
                    : isCyberpunk
                    ? 'font-body text-body-sm text-white'
                    : isBotanical
                    ? 'font-body text-body-sm text-[#1E2D24]'
                    : isSynth
                    ? 'font-body text-body-sm text-[#1C1C1A]'
                    : isNothing
                    ? 'font-body text-body-sm text-[#F4F4F0]'
                    : 'font-body text-body-sm text-dark-on-surface'
                }>
                  Ask me about your checklist, agenda, or anything on your mind. I can add and complete
                  tasks for you.
                </p>
              </div>
            )}
            {messages.map((message) => {
              const isUser = message.role === 'user';
              return (
                <div
                  key={message.id}
                  className={
                    isSwiss
                      ? `flex w-full flex-col gap-1 py-gutter-md ${
                          isUser ? 'items-end text-right' : 'items-start text-left'
                        }`
                      : `max-w-[88%] p-gutter-md ${
                          isKyoto ? 'rounded-[6px]' : isBotanical ? 'rounded-[16px]' : 'rounded-sm'
                        } ${
                          isUser
                            ? isKyoto
                              ? 'self-end border border-[#84A96C]/35 bg-[#84A96C]/10'
                              : isCyberpunk
                              ? 'self-end border border-[#FF1E56]/40 bg-[#FF1E56]/10'
                              : isBotanical
                              ? 'self-end border border-[#DCE2D6] bg-[#E5EAE1]'
                              : isSynth
                              ? 'self-end border border-[#FF5500]/40 bg-[#FF5500]/10'
                              : isNothing
                              ? 'self-end border border-[#D71921]/40 bg-[#2A1214]/40'
                              : 'self-end border border-dark-primary/30 bg-dark-primary-container/20'
                            : isKyoto
                              ? 'self-start border border-[#2F352C] bg-[#212520]'
                              : isCyberpunk
                              ? 'self-start border border-[#FF1E56]/30 bg-[#1A0D18]'
                              : isBotanical
                              ? 'self-start border border-[#DCE2D6] bg-[#F3F4EE]'
                              : isSynth
                              ? 'te-key self-start border border-[#C5C1B8] bg-[#F5F4F0]'
                              : isNothing
                                ? 'self-start rounded-xl border border-white/[0.10] bg-[#1E1E22]'
                                : 'smoked-glass-subcard self-start'
                        }`
                  }
                >
                  <span
                    className={`mb-1 block font-mono text-label-sm uppercase ${
                      isKyoto
                        ? isUser
                          ? 'text-[#D96B43]'
                          : 'text-[#84A96C]'
                        : isSwiss
                        ? isUser
                          ? 'text-[#DC2626]'
                          : 'text-[#525252]'
                        : isCyberpunk
                        ? isUser
                          ? 'text-[#FFAC41]'
                          : 'text-[#FF1E56]'
                        : isBotanical
                        ? isUser
                          ? 'text-[#C97A5B]'
                          : 'text-[#4E6B58]'
                        : isSynth
                        ? isUser
                          ? 'text-[#FF5500]'
                          : 'text-[#52524D]'
                        : isUser
                          ? 'text-[#D71921]'
                          : 'text-dark-primary'
                    }`}
                  >
                    {isUser ? 'YOU' : 'ATOM'} · {formatClock(message.timestamp)}
                  </span>
                  <p className={
                    isKyoto
                      ? 'whitespace-pre-wrap font-body text-body-sm text-[#EAE6DF]'
                      : isSwiss
                      ? 'whitespace-pre-wrap font-body text-body-sm text-[#0A0A0A]'
                      : isCyberpunk
                      ? 'whitespace-pre-wrap font-body text-body-sm text-white'
                      : isBotanical
                      ? 'whitespace-pre-wrap font-body text-body-sm text-[#1E2D24]'
                      : isSynth
                      ? 'whitespace-pre-wrap font-body text-body-sm text-[#1C1C1A]'
                      : isNothing
                      ? 'whitespace-pre-wrap font-body text-body-sm text-[#F4F4F0]'
                      : 'whitespace-pre-wrap font-body text-body-sm text-dark-on-surface'
                  }>
                    {message.text}
                  </p>
                </div>
              );
            })}
            {busy && (
              <div className={
                isKyoto
                  ? 'flex items-center gap-gutter-sm self-start rounded-[6px] border border-[#2F352C] bg-[#212520] px-gutter-md py-gutter-sm'
                  : isSwiss
                  ? 'flex items-center gap-gutter-sm py-gutter-md'
                  : isCyberpunk
                  ? 'flex items-center gap-gutter-sm self-start border border-[#FF1E56]/30 bg-[#1A0D18] px-gutter-md py-gutter-sm'
                  : isBotanical
                  ? 'flex items-center gap-gutter-sm self-start rounded-[16px] border border-[#DCE2D6] bg-[#F3F4EE] px-gutter-md py-gutter-sm'
                  : isSynth
                  ? 'te-key flex items-center gap-gutter-sm self-start rounded-sm border border-[#C5C1B8] bg-[#F5F4F0] px-gutter-md py-gutter-sm'
                  : isNothing
                  ? 'flex items-center gap-gutter-sm self-start rounded-xl border border-white/[0.10] bg-[#1E1E22] px-gutter-md py-gutter-sm'
                  : 'smoked-glass-subcard flex items-center gap-gutter-sm self-start rounded-sm px-gutter-md py-gutter-sm'
              }>
                <span className={
                  isKyoto
                    ? 'h-1.5 w-1.5 animate-pulse rounded-full bg-[#84A96C]'
                    : isSwiss
                    ? 'h-1.5 w-1.5 animate-pulse rounded-full bg-[#DC2626]'
                    : isCyberpunk
                    ? 'h-1.5 w-1.5 animate-pulse rounded-full bg-[#FFAC41]'
                    : isBotanical
                    ? 'h-1.5 w-1.5 animate-pulse rounded-full bg-[#6B8F71]'
                    : isSynth
                    ? 'h-1.5 w-1.5 animate-pulse rounded-full bg-[#FF5500]'
                    : isNothing
                    ? 'h-1.5 w-1.5 animate-pulse rounded-full bg-[#D71921]'
                    : 'h-1.5 w-1.5 animate-pulse rounded-full bg-dark-tertiary'
                } />
                <span className={
                  isKyoto
                    ? 'font-mono text-label-sm uppercase text-[#84A96C]'
                    : isSwiss
                    ? 'font-mono text-[10px] uppercase text-[#525252]'
                    : isCyberpunk
                    ? 'font-mono text-[11px] font-bold uppercase text-[#FFAC41]'
                    : isBotanical
                    ? 'font-mono text-mono-xs uppercase text-[#4E6B58]'
                    : isSynth
                    ? 'font-mono text-[10px] font-bold uppercase text-[#FF5500]'
                    : isNothing
                    ? 'font-mono text-label-sm uppercase text-[#D71921]'
                    : 'font-mono text-label-sm uppercase text-dark-tertiary'
                }>
                  Thinking
                </span>
              </div>
            )}
          </div>

          <form
            className={
              isKyoto
                ? 'mt-auto flex items-center gap-gutter-xs border-t border-[#2F352C] pt-2'
                : isSwiss
                ? 'mt-auto flex items-center border-t border-[#0A0A0A]'
                : isCyberpunk
                ? 'mt-auto flex items-center gap-gutter-xs border-t border-[#FF1E56]/30 pt-2'
                : isBotanical
                ? 'mt-auto flex items-center gap-gutter-sm border-t border-[#DCE2D6] pt-2'
                : isSynth
                ? 'mt-auto flex items-center gap-gutter-sm'
                : isCockpit
                ? 'mt-auto flex items-center gap-gutter-xs border-t border-[#232A27] pt-2'
                : isTerminal
                ? 'mt-auto flex items-center gap-2 border border-[#10B981]/35 bg-[#030604] px-2.5 py-1.5'
                : isNothing
                  ? 'mt-auto flex items-center gap-2 border-t border-dashed border-white/[0.15] pt-gutter-sm'
                  : isEditorial
                    ? 'mt-auto flex items-center gap-gutter-sm border-t border-[#382F29] pt-2'
                    : 'mt-auto flex items-center gap-gutter-sm border-t border-dark-outline-variant/60 pt-gutter-sm'
            }
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
          >
            {isTerminal && (
              <span className="font-mono text-body-sm text-[#34D399]" aria-hidden="true">
                &gt;
              </span>
            )}
            <input
              type="text"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={
                isSwiss
                  ? busy
                    ? 'Waiting for ATOM...'
                    : 'Message Atom...'
                  : isCyberpunk
                  ? busy
                    ? 'WAITING FOR ATOM...'
                    : 'TRANSMIT_MESSAGE...'
                  : isSynth
                  ? busy
                    ? 'WAITING FOR ATOM...'
                    : 'MESSAGE ATOM...'
                  : isCockpit
                  ? busy
                    ? 'WAITING FOR ATOM...'
                    : 'TRANSMIT DIRECTIVE...'
                  : isTerminal
                    ? busy
                      ? 'awaiting_response ...'
                      : 'prompt --model=flash ...'
                    : busy
                      ? 'Waiting for ATOM…'
                      : 'Message Atom...'
              }
              disabled={busy}
              className={
                isKyoto
                  ? 'flex-1 rounded-[6px] border border-[#2F352C] bg-[#141613] px-3 py-2 font-body text-body-sm text-[#EAE6DF] placeholder:text-[#6E736B] focus:border-[#84A96C] focus:outline-none disabled:opacity-60'
                  : isSwiss
                  ? 'min-w-0 flex-1 rounded-none border-0 bg-white px-gutter-md py-3 font-body text-body-sm text-[#0A0A0A] placeholder:text-[#737373] focus:outline-none disabled:opacity-60'
                  : isCyberpunk
                  ? 'flex-1 border border-[#FF1E56]/40 bg-[#09060A] px-3 py-2 font-mono text-body-sm text-white placeholder:text-[#7F3D57] focus:border-[#FFAC41] focus:outline-none disabled:opacity-60'
                  : isBotanical
                  ? 'flex-1 rounded-full border border-[#D4DDD0] bg-[#F3F4EE] px-4 py-2.5 font-body text-body-sm text-[#1E2D24] placeholder:text-[#7D9183] focus:border-[#2F4F3E] focus:outline-none disabled:opacity-60'
                  : isSynth
                  ? 'flex-1 rounded-sm border border-[#C5C1B8] bg-[#F5F4F0] px-3 py-2.5 font-mono text-body-sm text-[#1C1C1A] placeholder:text-[#787670] focus:border-[#FF5500] focus:outline-none disabled:opacity-60'
                  : isCockpit
                  ? 'flex-1 rounded-none border border-[#232A27] bg-[#0B0E0D] px-3 py-2 font-mono text-body-sm text-white placeholder:text-[#4B5563] focus:border-[#F59E0B] focus:outline-none disabled:opacity-60'
                  : isTerminal
                  ? 'flex-1 border-0 bg-transparent p-0 font-mono text-body-sm text-[#A7F3D0] placeholder:text-[#065F46] focus:outline-none disabled:opacity-60'
                  : isNothing
                    ? 'flex-1 rounded-xl bg-[#0D0D0F] border border-white/15 px-3.5 py-2.5 font-body text-body-sm text-[#F4F4F0] placeholder:text-[#71717A] focus:border-[#D71921] focus:ring-0 disabled:opacity-60'
                    : isMaterial
                      ? 'flex-1 rounded-full border border-[#49454F] bg-[#2B2930] px-4 py-2.5 text-body-sm text-[#E6E0E9] placeholder:text-[#CAC4D0]/70 focus:border-[#D0BCFF] focus:outline-none disabled:opacity-60'
                      : isEditorial
                        ? 'recessed-glass-input flex-1 rounded-md px-gutter-md py-gutter-sm text-body-sm text-dark-on-surface focus:border-[#D4A373] focus:outline-none disabled:opacity-60'
                        : 'recessed-glass-input flex-1 rounded-sm px-gutter-md py-gutter-sm text-body-sm text-dark-on-surface focus:border-dark-primary focus:outline-none disabled:opacity-60'
              }
            />
            <button
              type="submit"
              aria-label="Send message"
              disabled={!draft.trim() || busy}
              className={
                isKyoto
                  ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-[6px] bg-[#D96B43] text-[#141613] transition-colors hover:bg-[#E07A53] disabled:opacity-40'
                  : isSwiss
                  ? 'flex shrink-0 items-center justify-center self-stretch bg-[#DC2626] px-5 font-mono text-label-sm font-medium uppercase text-white transition-colors hover:bg-[#B91C1C] disabled:opacity-40'
                  : isCyberpunk
                  ? 'flex h-10 w-10 shrink-0 items-center justify-center bg-[#FFAC41] text-[#09060A] transition-colors hover:bg-[#FFC46B] disabled:opacity-40'
                  : isBotanical
                  ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#C97A5B] text-white transition-colors hover:bg-[#B86A4C] disabled:opacity-40'
                  : isSynth
                  ? 'te-key-orange flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FF5500] text-white transition-colors hover:bg-[#E64D00] disabled:opacity-40'
                  : isCockpit
                  ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#F59E0B] text-[#0B0E0D] transition-colors hover:bg-[#D98E0A] disabled:opacity-40'
                  : isTerminal
                  ? 'shrink-0 font-mono text-[11px] font-bold text-[#34D399] disabled:opacity-40'
                  : isEink
                    ? 'flex h-10 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1C1917] text-[#F5F1E8] disabled:opacity-40'
                    : isNothing
                      ? 'w-11 h-11 shrink-0 rounded-xl bg-[#D71921] text-white flex items-center justify-center transition-colors hover:bg-[#D71921]/90 disabled:opacity-50'
                      : isMaterial
                        ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#D0BCFF] text-[#381E72] transition-opacity hover:opacity-90 disabled:opacity-40'
                        : isEditorial
                          ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#D4A373] text-[#161311] transition-colors hover:bg-[#E0B184] disabled:opacity-40'
                          : 'flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-dark-primary-container text-dark-on-primary-container transition-colors hover:bg-dark-primary disabled:opacity-40'
              }
            >
              {isSwiss ? (
                'SEND'
              ) : isTerminal ? (
                '[SEND]'
              ) : (
                <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                  arrow_upward
                </span>
              )}
            </button>
          </form>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              className={
                isKyoto
                  ? 'self-end font-mono text-mono-xs text-[#8B877E] transition-colors hover:text-[#F87171]'
                  : isSwiss
                  ? 'self-end px-gutter-md py-2 font-mono text-[10px] uppercase text-[#525252] hover:text-[#DC2626]'
                  : isCyberpunk
                  ? 'self-end font-mono text-[10px] uppercase text-[#9D6B82] hover:text-[#FF1E56]'
                  : isBotanical
                  ? 'self-end font-mono text-mono-xs uppercase text-[#6B8F71] hover:text-[#B91C1C]'
                  : isSynth
                  ? 'self-end font-mono text-[10px] font-bold uppercase text-[#52524D] hover:text-[#DC2626]'
                  : isNothing
                  ? 'self-end font-mono text-label-sm uppercase text-[#D71921] hover:text-[#D71921]/70'
                  : 'self-end font-mono text-label-sm uppercase text-dark-on-surface-variant hover:text-dark-error'
              }
            >
              Clear chat
            </button>
          )}
        </>
      )}
    </CardShell>
  );
}
