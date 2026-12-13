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
  onNewChat: () => void;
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
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeSession = sessions.find((s) => s.id === activeSessionId);
  const messages = activeSession?.messages ?? [];

  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    const raf = requestAnimationFrame(() => {
      node.scrollTop = node.scrollHeight;
    });
    return () => cancelAnimationFrame(raf);
  }, [messages.length, busy, activeSessionId]);

  const isUtility =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'utility';
  const isNiagara =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'niagara';

  const submit = () => {
    const value = draft.trim();
    if (!value || busy) return;
    onSend(value);
    setDraft('');
  };

  // Session list view (Gemini-style sidebar)
  if (!activeSessionId) {
    return (
      <CardShell
        icon="chat_bubble"
        title="Atom Chat"
        subtitle={hasApiKey ? model : 'No API key set'}
        onClose={onClose}
      >
        {!hasApiKey ? (
          <div className="smoked-glass-subcard flex flex-col gap-gutter-sm rounded-sm p-gutter-md">
            <p className="font-body text-body-sm text-dark-on-surface">
              Add your Gemini API key to talk to ATOM. The key and the whole conversation stay on this
              phone — nothing is sent to an ATOM server.
            </p>
            <button
              type="button"
              onClick={onOpenConfig}
              className="glass-btn rounded-sm px-gutter-md py-2.5 font-label text-label-lg font-semibold text-dark-primary"
            >
              Open Configuration
            </button>
          </div>
        ) : (
          <>
            <div
              className={
                isUtility
                  ? '-mx-gutter-md -mt-gutter-md flex items-center gap-gutter-sm border-b border-[#2B3129] bg-[#141713] p-gutter-md'
                  : isNiagara
                    ? 'flex items-center gap-gutter-sm border-b border-white/10 pb-gutter-sm'
                    : 'flex items-center gap-gutter-sm border-b border-dark-outline-variant/60 pb-gutter-sm'
              }
            >
              <button
                type="button"
                onClick={onNewChat}
                className={
                  isUtility
                    ? 'rounded-none border border-[#84CC16] bg-[#252D20] px-4 py-2 font-mono text-label-sm font-bold text-[#A3E635]'
                    : isNiagara
                      ? 'rounded-lg border border-[#86EFAC]/40 bg-[#0F1E16] px-4 py-2 font-body text-body-sm font-medium text-[#86EFAC]'
                      : 'glass-btn rounded-sm px-gutter-md py-2 font-label text-label-sm font-semibold text-dark-primary'
                }
              >
                New chat
              </button>
            </div>

            <div className="no-scrollbar flex flex-1 min-h-0 flex-col gap-gutter-xs overflow-y-auto">
              {sessions.length === 0 && (
                <p className="py-gutter-lg text-center font-body text-body-sm text-dark-on-surface-variant">
                  No chats yet. Tap "New chat" to start a conversation.
                </p>
              )}
              {sessions.map((session) => (
                <button
                  key={session.id}
                  type="button"
                  onClick={() => onSwitchChat(session.id)}
                  className="flex items-center justify-between gap-gutter-sm rounded-sm p-gutter-sm text-left transition-colors hover:bg-dark-surface-container-high"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-body text-body-sm text-dark-on-surface truncate">
                      {session.title}
                    </p>
                    <span className="font-mono text-mono-xs uppercase text-dark-on-surface-variant">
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
                    className="flex h-6 w-6 items-center justify-center rounded text-dark-on-surface-variant hover:text-dark-error"
                  >
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      delete
                    </span>
                  </button>
                </button>
              ))}
            </div>

            {sessions.length > 0 && (
              <p className="mt-gutter-sm font-mono text-mono-xs uppercase text-center text-dark-on-surface-variant">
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
      subtitle={hasApiKey ? model : 'No API key set'}
      onClose={() => onSwitchChat(null)}
    >
      {!hasApiKey ? (
        <div className="smoked-glass-subcard flex flex-col gap-gutter-sm rounded-sm p-gutter-md">
          <p className="font-body text-body-sm text-dark-on-surface">
            Add your Gemini API key to talk to ATOM. The key and the whole conversation stay on this
            phone — nothing is sent to an ATOM server.
          </p>
          <button
            type="button"
            onClick={onOpenConfig}
            className="rounded-sm bg-dark-primary-container py-2.5 font-label text-label-lg font-semibold text-dark-on-primary-container"
          >
            Open Configuration
          </button>
        </div>
      ) : (
        <>
          <div
            ref={scrollRef}
            className="no-scrollbar flex flex-1 min-h-0 flex-col gap-gutter-sm overflow-y-auto"
          >
            {messages.length === 0 && (
              <div className="smoked-glass-subcard self-start rounded-sm p-gutter-md">
                <span className="mb-1 block font-mono text-label-sm uppercase text-dark-primary">
                  ATOM
                </span>
                <p className="font-body text-body-sm text-dark-on-surface">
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
                  className={`max-w-[88%] rounded-sm p-gutter-md ${
                    isUser
                      ? 'self-end border border-dark-primary/30 bg-dark-primary-container/20'
                      : 'smoked-glass-subcard self-start'
                  }`}
                >
                  <span
                    className={`mb-1 block font-mono text-label-sm uppercase ${
                      isUser ? 'text-dark-on-surface-variant' : 'text-dark-primary'
                    }`}
                  >
                    {isUser ? 'YOU' : 'ATOM'} · {formatClock(message.timestamp)}
                  </span>
                  <p className="whitespace-pre-wrap font-body text-body-sm text-dark-on-surface">
                    {message.text}
                  </p>
                </div>
              );
            })}
            {busy && (
              <div className="smoked-glass-subcard flex items-center gap-gutter-sm self-start rounded-sm px-gutter-md py-gutter-sm">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-dark-tertiary" />
                <span className="font-mono text-label-sm uppercase text-dark-tertiary">
                  Thinking
                </span>
              </div>
            )}
          </div>

          <form
            className="mt-auto flex items-center gap-gutter-sm border-t border-dark-outline-variant/60 pt-gutter-sm"
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
          >
            <input
              type="text"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={busy ? 'Waiting for ATOM…' : 'Command Atom...'}
              disabled={busy}
              className="recessed-glass-input flex-1 rounded-sm px-gutter-md py-gutter-sm text-body-sm text-dark-on-surface focus:border-dark-primary focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              aria-label="Send command"
              disabled={!draft.trim() || busy}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-dark-primary-container text-dark-on-primary-container transition-colors hover:bg-dark-primary disabled:opacity-40"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                send
              </span>
            </button>
          </form>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="self-end font-mono text-label-sm uppercase text-dark-on-surface-variant hover:text-dark-error"
            >
              Clear chat
            </button>
          )}
        </>
      )}
    </CardShell>
  );
}
