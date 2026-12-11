import { useState } from 'react';
import type { AtomApp } from '../hooks/useAtomApp';
import { AgendaCardView } from './cards/AgendaCardView';
import { ChatCardView } from './cards/ChatCardView';
import { ChecklistCardView } from './cards/ChecklistCardView';
import { LogsCardView } from './cards/LogsCardView';
import { NotesCardView } from './cards/NotesCardView';

type CardId = 'checklist' | 'logs' | 'notes' | 'agenda' | 'chat';

const TRAY: Array<{ id: CardId; icon: string; label: string }> = [
  { id: 'checklist', icon: 'checklist', label: 'Daily Checklist' },
  { id: 'logs', icon: 'history', label: 'Logs' },
  { id: 'agenda', icon: 'calendar_today', label: 'Agenda & Events' },
  { id: 'notes', icon: 'description', label: 'Notes' },
  { id: 'chat', icon: 'chat_bubble', label: 'Atom Chat' }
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
  onOpenVoice: () => void;
  onOpenConfig: () => void;
  voiceMinimized?: boolean;
}

export function HomeScreen({ app, onOpenVoice, onOpenConfig, voiceMinimized = false }: HomeScreenProps) {
  const { data } = app.store;
  const [activeCard, setActiveCard] = useState<CardId | null>('checklist');
  const [activeChatSessionId, setActiveChatSessionId] = useState<string | null>(null);
  const status = STATUS[app.status] ?? STATUS.idle;
  const hasApiKey = app.hasApiKey;

  const activeTasks = data.checklist.filter((item) => !item.completed).length;
  const upcomingEvents = data.agenda.filter(
    (event) => new Date(event.startIso).getTime() >= Date.now()
  ).length;

  return (
    <div className="relative z-10 mx-auto flex min-h-0 w-full max-w-[430px] flex-1 flex-col overflow-hidden pb-[90px]">
      <header
        className={`relative z-30 shrink-0 px-2.5 pb-1 ${
          voiceMinimized ? 'pt-1' : 'pt-gutter-md safe-top'
        }`}
      >
        <div className="smoked-glass-panel flex items-center justify-between gap-gutter-sm rounded-lg px-gutter-md py-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <img
              src="/atom.svg"
              alt="ATOM logo"
              className="h-9 w-9 shrink-0 rounded-sm shadow-[0_0_14px_rgba(56,189,248,0.2)]"
            />
            <div className="flex items-center gap-gutter-xs">
              <span className="font-headline text-headline-md tracking-tight text-dark-on-surface">
                ATOM
              </span>
              <span
                className={`flex items-center gap-1 rounded-full border px-gutter-sm py-0.5 font-mono text-label-sm uppercase ${status.pill}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                {status.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={onOpenConfig}
              aria-label="Open Configuration"
              className={`tray-glass-idle relative inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:text-dark-on-surface ${
                hasApiKey ? 'text-dark-on-surface-variant' : 'text-warning'
              }`}
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                tune
              </span>
              {!hasApiKey && (
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-warning" />
              )}
            </button>
            <button
              type="button"
              onClick={onOpenVoice}
              aria-label="Open Voice Mode"
              className="tray-glass-active inline-flex h-10 w-10 items-center justify-center rounded-full text-dark-primary transition-colors hover:text-dark-on-surface"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                graphic_eq
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex min-h-0 flex-1 flex-col px-2.5 pt-1">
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

        {activeCard === null ? (
          <section className="card-expand-anim flex flex-col items-center justify-center gap-gutter-lg py-gutter-xl text-center">
            <div className="relative flex h-36 w-36 items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-dark-primary-container/15 blur-2xl" />
              <img
                src="/atom.svg"
                alt="ATOM Core"
                className="core-breath h-24 w-24 rounded-lg shadow-[0_0_32px_rgba(56,189,248,0.25)]"
              />
            </div>
            <div className="flex max-w-[280px] flex-col items-center gap-gutter-xs">
              <h1 className="font-headline text-headline-lg text-dark-on-surface">
                Ready when you are
              </h1>
              <p className="text-pretty font-body text-body-sm text-dark-on-surface-variant">
                Tap any round icon in the tray below to expand a card. Tap the same icon again to close
                it.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
              <span className="smoked-glass-subcard rounded-full px-gutter-sm py-gutter-xs font-mono text-label-sm uppercase text-dark-primary">
                {activeTasks} Active Task{activeTasks === 1 ? '' : 's'}
              </span>
              <span className="smoked-glass-subcard rounded-full px-gutter-sm py-gutter-xs font-mono text-label-sm uppercase text-dark-secondary">
                {upcomingEvents} Agenda Block{upcomingEvents === 1 ? '' : 's'}
              </span>
            </div>
          </section>
        ) : (
          <div key={activeCard} className="card-expand-anim flex flex-1 flex-col min-h-0">
            {activeCard === 'checklist' && (
              <ChecklistCardView
                items={data.checklist}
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
      </main>

      <nav
        aria-label="Module tray"
        className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-20px)] max-w-[410px] -translate-x-1/2"
      >
        <div className="smoked-glass-panel rounded-full px-gutter-md py-gutter-xs">
          <div className="no-scrollbar flex items-center justify-between overflow-x-auto px-2 py-1.5">
            {TRAY.map((item) => {
              const isActive = activeCard === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={item.label}
                  aria-expanded={isActive}
                  onClick={() =>
                    setActiveCard((current) => (current === item.id ? null : item.id))
                  }
                  className="flex shrink-0 items-center justify-center"
                >
                  <span
                    className={`flex h-12 w-12 items-center justify-center rounded-full transition-transform duration-state-change ${
                      isActive
                        ? 'tray-glass-active -translate-y-0.5 text-dark-primary'
                        : 'tray-glass-idle text-dark-on-surface-variant hover:text-dark-on-surface'
                    }`}
                  >
                    <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                      {item.icon}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>
    </div>
  );
}
