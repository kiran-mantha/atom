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
  tag: ChecklistTag;
  onTagChange: (tag: ChecklistTag) => void;
  onAdd: (title: string, tag: ChecklistTag) => void;
  onToggle: (id: string, completed: boolean) => void;
  onDelete: (id: string) => void;
  onClearCompleted: () => void;
  onClose: () => void;
}

export function ChecklistCardView({
  items,
  tag,
  onTagChange,
  onAdd,
  onToggle,
  onDelete,
  onClearCompleted,
  onClose
}: ChecklistCardViewProps) {
  const [draft, setDraft] = useState('');
  const isUtility =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'utility';
  const isNiagara =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'niagara';
  const isNothing =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'nothing';
  const isSpatial =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'spatial';
  const isTerminal =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'terminal';
  const isEditorial =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'editorial';
  const cycleTag = () => {
    const idx = TAGS.findIndex((t) => t.value === tag);
    onTagChange(TAGS[(idx + 1) % TAGS.length].value);
  };
  const visibleItems = items.filter((item) => item.tag === tag);
  const activeItems = visibleItems.filter((item) => !item.completed);
  const completedItems = visibleItems.filter((item) => item.completed);
  const completedTotal = items.filter((item) => item.completed).length;
  const orderedItems = [...activeItems, ...completedItems];
  const active = activeItems.length;

  const submit = () => {
    const value = draft.trim();
    if (!value) return;
    onAdd(value, tag);
    setDraft('');
  };

  return (
    <CardShell
      icon="checklist"
      title="Daily Tasks"
      subtitle={`${active} Active`}
      minimalEditorial={isEditorial}
      headerRight={
        isSpatial ? (
          <button
            type="button"
            onClick={cycleTag}
            aria-label={`Filter category: ${tag}`}
            className="rounded-full border border-[#C084FC]/40 bg-[#C084FC]/20 px-2.5 py-1 font-mono text-label-sm uppercase text-[#E9D5FF] transition-colors hover:bg-[#C084FC]/30"
          >
            {tag}
          </button>
        ) : undefined
      }
      onClose={onClose}
    >
      <form
        className={`flex flex-col ${isUtility ? '' : 'gap-gutter-sm'}`}
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        {isTerminal ? (
          <div className="flex items-center gap-2 border border-[#10B981]/35 bg-[#030604] px-2.5 py-1.5">
            <span className="font-mono text-body-sm text-[#34D399]" aria-hidden="true">
              &gt;
            </span>
            <input
              type="text"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={`add_task --tag=${tag} ...`}
              maxLength={120}
              className="flex-1 border-0 bg-transparent p-0 font-mono text-body-sm text-[#A7F3D0] placeholder:text-[#065F46] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Add task"
              disabled={!draft.trim()}
              className="shrink-0 font-mono text-[11px] font-bold text-[#34D399] disabled:opacity-40"
            >
              [ENTER]
            </button>
          </div>
        ) : (
          <div
            className={
              isNothing
                ? 'flex items-center gap-2'
                : `flex items-center gap-gutter-sm ${
                    isUtility ? '-mx-gutter-md -mt-gutter-md border-b border-[#2B3129] bg-[#141713] p-gutter-md' : ''
                  }`
            }
          >
            <input
              type="text"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Add task..."
              maxLength={120}
              className={
                isUtility
                  ? 'flex-1 rounded-none border border-[#384036] bg-[#0D0F0C] px-3 py-2 text-body-sm text-white placeholder:text-[#6B7266] focus:border-[#84CC16] focus:outline-none'
                  : isNothing
                    ? 'flex-1 rounded-xl border border-white/[0.15] bg-[#0D0D0F] px-3.5 py-2.5 font-body text-body-sm text-[#F4F4F0] placeholder:text-[#71717A] focus:border-[#D71921] focus:outline-none'
                    : isEditorial
                      ? 'recessed-glass-input flex-1 rounded-md px-gutter-md py-gutter-sm text-body-sm text-dark-on-surface focus:border-[#D4A373] focus:outline-none'
                      : 'recessed-glass-input flex-1 rounded-sm px-gutter-md py-gutter-sm text-body-sm text-dark-on-surface focus:border-dark-primary focus:outline-none'
              }
            />
            <button
              type="submit"
              aria-label="Add task"
              disabled={!draft.trim()}
              className={
                isUtility
                  ? 'shrink-0 rounded-none bg-[#65A30D] px-4 py-2 font-label text-label-lg font-bold text-[#0A0E08] disabled:opacity-40'
                  : isNothing
                    ? 'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/[0.15] bg-[#27272A] text-[#F4F4F0] disabled:opacity-40'
                    : isEditorial
                      ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-dark-primary-container text-dark-on-primary-container transition-colors hover:bg-dark-primary disabled:opacity-40'
                      : 'flex h-10 shrink-0 items-center justify-center rounded-sm bg-dark-primary-container px-3.5 font-mono text-label-sm font-bold text-dark-on-primary-container transition-colors hover:bg-dark-primary disabled:opacity-40'
              }
            >
              {isUtility ? (
                'Add'
              ) : (
                <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                  add
                </span>
              )}
            </button>
          </div>
        )}
        {isUtility ? (
          <div className="-mx-gutter-md grid grid-cols-3 border-b border-[#2B3129] bg-[#181B17]">
            {TAGS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => onTagChange(option.value)}
                className={`border-b-2 py-2 text-center font-mono text-label-sm uppercase transition-colors ${
                  tag === option.value
                    ? 'border-[#84CC16] bg-[#212620] text-white'
                    : 'border-transparent text-[#94A390] hover:text-white'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        ) : isNothing ? (
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {TAGS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onTagChange(option.value)}
                  className={`rounded-full border px-3 py-1 font-mono text-[10px] uppercase transition-colors ${
                    tag === option.value
                      ? 'border-white/[0.25] bg-[#27272A] text-white'
                      : 'border-white/[0.15] text-[#A1A1AA]'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        ) : isSpatial ? null : isEditorial ? null : isTerminal ? (
          <div className="flex items-center gap-2">
            {TAGS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => onTagChange(option.value)}
                className={`border px-2.5 py-1 font-mono text-[11px] uppercase transition-colors ${
                  tag === option.value
                    ? 'border-[#34D399] bg-[#34D399] font-bold text-[#042F21]'
                    : 'border-[#10B981]/35 bg-[#030604] text-[#34D399] hover:border-[#34D399]'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-1">
            {TAGS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => onTagChange(option.value)}
                className={`rounded-full border px-gutter-sm py-0.5 font-mono text-label-sm uppercase transition-colors ${
                  tag === option.value
                    ? isNiagara
                      ? 'border-[#86EFAC]/50 bg-[#0F1E16] text-[#86EFAC]'
                      : 'border-dark-primary/50 bg-dark-primary-container/20 text-dark-primary'
                    : 'border-dark-outline-variant text-dark-on-surface-variant'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}
      </form>

      <div
        className={`no-scrollbar flex flex-1 min-h-0 flex-col overflow-y-auto ${
          isUtility
            ? '-mx-gutter-md divide-y divide-[#2B3129]'
            : isNothing
              ? 'gap-2.5'
              : 'gap-gutter-sm'
        }`}
      >
        {items.length === 0 && (
          <p className="py-gutter-lg text-center font-body text-body-sm text-dark-on-surface-variant">
            Nothing here yet. Add a task above, or just say “add milk to my list” in Voice or Chat.
          </p>
        )}
        {orderedItems.map((item) => (
          <div
            key={item.id}
            className={
              isNothing
                ? 'flex items-start gap-3 rounded-xl border border-dashed border-white/[0.15] bg-[#161618] p-3.5'
                : isTerminal
                  ? 'flex items-start gap-2.5 border border-[#10B981]/20 bg-[#09130C] p-2.5'
                  : isEditorial
                    ? 'flex items-start gap-gutter-sm smoked-glass-subcard !border-0 rounded-md p-gutter-md'
                    : `flex items-start gap-gutter-sm ${
                        isUtility
                          ? 'px-gutter-md py-3'
                          : 'smoked-glass-subcard rounded-sm p-gutter-md'
                      }`
            }
          >
            {isTerminal ? (
              <button
                type="button"
                role="checkbox"
                aria-checked={item.completed}
                aria-label={item.completed ? `Reopen ${item.title}` : `Complete ${item.title}`}
                onClick={() => onToggle(item.id, !item.completed)}
                className="mt-0.5 shrink-0 font-mono text-body-sm text-[#34D399]"
              >
                {item.completed ? '[x]' : '[ ]'}
              </button>
            ) : (
              <button
                type="button"
                role="checkbox"
                aria-checked={item.completed}
                aria-label={item.completed ? `Reopen ${item.title}` : `Complete ${item.title}`}
                onClick={() => onToggle(item.id, !item.completed)}
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border transition-colors ${
                  isUtility
                    ? 'rounded-none'
                    : isNothing || isNiagara || isEditorial
                      ? 'rounded-full'
                      : 'rounded'
                } ${
                  item.completed
                    ? isUtility
                      ? 'border-[#84CC16] bg-[#84CC16] text-[#0A0E08]'
                      : isNothing
                        ? 'border-[#F4F4F0] bg-[#F4F4F0] text-[#0D0D0F]'
                        : isNiagara
                          ? 'border-[#86EFAC] bg-[#86EFAC] text-[#052E16]'
                          : 'border-dark-primary-container bg-dark-primary-container text-dark-on-primary-container'
                    : isUtility
                      ? 'border-[#525D4F] bg-[#0D0F0C] text-transparent'
                      : isNothing
                        ? 'border-white/40 bg-transparent text-transparent'
                        : isNiagara
                          ? 'border-white/30 bg-transparent text-transparent'
                          : 'border-dark-outline bg-transparent text-transparent'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  check
                </span>
              </button>
            )}
            <div className="flex min-w-0 flex-1 flex-col gap-gutter-xs">
              <span
                className={
                  isNothing
                    ? `font-body text-body-sm ${
                        item.completed ? 'text-[#71717A] line-through' : 'text-[#F4F4F0]'
                      }`
                    : isTerminal
                      ? `font-mono text-body-sm text-[#D1FAE5] ${
                          item.completed ? 'line-through opacity-50' : ''
                        }`
                      : `font-body text-body-md text-dark-on-surface ${
                          item.completed ? 'line-through opacity-50' : ''
                        }`
                }
              >
                {item.title}
              </span>
              <span
                className={
                  isNothing
                    ? 'font-mono text-[10px] uppercase text-[#D71921]'
                    : isTerminal
                      ? `font-mono text-[10px] ${
                          item.tag === 'work' ? 'text-[#FBBF24]' : 'text-[#34D399]'
                        }`
                      : `font-mono text-label-sm uppercase ${TAG_TEXT[item.tag]}`
                }
              >
                {isTerminal ? `--tag=${item.tag.toUpperCase()}` : item.tag}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onDelete(item.id)}
              aria-label={`Delete ${item.title}`}
              className={
                isNothing
                  ? 'mt-0.5 text-[#71717A] hover:text-[#D71921]'
                  : 'mt-0.5 text-dark-on-surface-variant hover:text-dark-error'
              }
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
