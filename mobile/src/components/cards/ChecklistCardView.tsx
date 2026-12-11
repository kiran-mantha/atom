import { useState } from 'react';
import type { ChecklistItem, ChecklistTag } from '../../lib/types';
import { CardShell } from './CardShell';

const TAGS: Array<{ value: ChecklistTag; label: string }> = [
  { value: 'today', label: 'Today' },
  { value: 'work', label: 'Work' },
  { value: 'errands', label: 'Errands' }
];

const TAG_TEXT: Record<ChecklistTag, string> = {
  today: 'text-dark-secondary',
  work: 'text-dark-tertiary',
  errands: 'text-dark-primary'
};

interface ChecklistCardViewProps {
  items: ChecklistItem[];
  onAdd: (title: string, tag: ChecklistTag) => void;
  onToggle: (id: string, completed: boolean) => void;
  onDelete: (id: string) => void;
  onClearCompleted: () => void;
  onClose: () => void;
}

export function ChecklistCardView({
  items,
  onAdd,
  onToggle,
  onDelete,
  onClearCompleted,
  onClose
}: ChecklistCardViewProps) {
  const [draft, setDraft] = useState('');
  const [tag, setTag] = useState<ChecklistTag>('today');
  const activeItems = items.filter((item) => !item.completed);
  const completedItems = items.filter((item) => item.completed);
  const orderedItems = [...activeItems, ...completedItems];
  const active = activeItems.length;
  const done = completedItems.length;

  const submit = () => {
    const value = draft.trim();
    if (!value) return;
    onAdd(value, tag);
    setDraft('');
  };

  return (
    <CardShell
      icon="checklist"
      title="Daily Checklist"
      subtitle={`${active} Active · Stored On Device`}
      onClose={onClose}
    >
      <form
        className="flex flex-col gap-gutter-sm"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <div className="flex items-center gap-gutter-sm">
          <input
            type="text"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Add task..."
            maxLength={120}
            className="recessed-glass-input flex-1 rounded-sm px-gutter-md py-gutter-sm text-body-sm text-dark-on-surface focus:border-dark-primary focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Add task"
            disabled={!draft.trim()}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-dark-primary-container text-dark-on-primary-container transition-colors hover:bg-dark-primary disabled:opacity-40"
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              add
            </span>
          </button>
        </div>
        <div className="flex items-center gap-1">
          {TAGS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setTag(option.value)}
              className={`rounded-full border px-gutter-sm py-0.5 font-mono text-label-sm uppercase transition-colors ${
                tag === option.value
                  ? 'border-dark-primary/50 bg-dark-primary-container/20 text-dark-primary'
                  : 'border-dark-outline-variant text-dark-on-surface-variant'
              }`}
            >
              {option.label}
            </button>
          ))}
          {done > 0 && (
            <button
              type="button"
              onClick={onClearCompleted}
              className="ml-auto font-mono text-label-sm uppercase text-dark-on-surface-variant hover:text-dark-error"
            >
              Clear done ({done})
            </button>
          )}
        </div>
      </form>

      <div className="no-scrollbar flex flex-1 min-h-0 flex-col gap-gutter-sm overflow-y-auto">
        {items.length === 0 && (
          <p className="py-gutter-lg text-center font-body text-body-sm text-dark-on-surface-variant">
            Nothing here yet. Add a task above, or just say “add milk to my list” in Voice or Chat.
          </p>
        )}
        {orderedItems.map((item) => (
          <div
            key={item.id}
            className="smoked-glass-subcard flex items-start gap-gutter-sm rounded-sm p-gutter-md"
          >
            <button
              type="button"
              role="checkbox"
              aria-checked={item.completed}
              aria-label={item.completed ? `Reopen ${item.title}` : `Complete ${item.title}`}
              onClick={() => onToggle(item.id, !item.completed)}
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                item.completed
                  ? 'border-dark-primary-container bg-dark-primary-container text-dark-on-primary-container'
                  : 'border-dark-outline bg-transparent text-transparent'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                check
              </span>
            </button>
            <div className="flex min-w-0 flex-1 flex-col gap-gutter-xs">
              <span
                className={`font-body text-body-md text-dark-on-surface ${
                  item.completed ? 'line-through opacity-50' : ''
                }`}
              >
                {item.title}
              </span>
              <span className={`font-mono text-label-sm uppercase ${TAG_TEXT[item.tag]}`}>
                {item.tag}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onDelete(item.id)}
              aria-label={`Delete ${item.title}`}
              className="mt-0.5 text-dark-on-surface-variant hover:text-dark-error"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                delete
              </span>
            </button>
          </div>
        ))}
      </div>
    </CardShell>
  );
}
