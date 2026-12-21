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

const COCKPIT_TAG: Record<ChecklistTag, { border: string; text: string; bg: string }> = {
  today: { border: 'border-[#10B981]', text: 'text-[#10B981]', bg: 'bg-[#10B981]' },
  work: { border: 'border-[#F59E0B]', text: 'text-[#F59E0B]', bg: 'bg-[#F59E0B]' },
  errands: { border: 'border-[#38BDF8]', text: 'text-[#38BDF8]', bg: 'bg-[#38BDF8]' }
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
  const activeByTag = TAGS.reduce<Record<ChecklistTag, number>>(
    (counts, option) => {
      counts[option.value] = items.filter(
        (item) => item.tag === option.value && !item.completed
      ).length;
      return counts;
    },
    { today: 0, work: 0, errands: 0 }
  );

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
      subtitle={isKyoto ? `${String(active).padStart(2, '0')} active` : `${active} Active`}
      kyotoCard={isKyoto}
      minimalEditorial={isEditorial}
      minimalCockpit={isCockpit}
      minimalBotanical={isBotanical}
      swissFlush={isSwiss}
      swissEyebrow="01 / TASKS"
      swissStatLabel="ACTIVE"
      swissStatValue={String(active).padStart(2, '0')}
      synthBadge={
        isSynth ? (
          <div className="shrink-0 rounded-sm border border-[#44443E] bg-[#2C2C28] px-3 py-1 font-mono text-headline-md text-[#FF5500]">
            {String(active).padStart(2, '0')}
          </div>
        ) : undefined
      }
      headerRight={
        isCyberpunk ? (
          <span className="shrink-0 border border-[#FF1E56]/50 bg-[#FF1E56]/20 px-2 py-0.5 font-mono text-[11px] text-[#FF1E56]">
            {String(active).padStart(2, '0')} ACTIVE
          </span>
        ) : isSpatial ? (
          <button
            type="button"
            onClick={cycleTag}
            aria-label={`Filter category: ${tag}`}
            className="rounded-full border border-[#C084FC]/40 bg-[#C084FC]/20 px-2.5 py-1 font-mono text-label-sm uppercase text-[#E9D5FF] transition-colors hover:bg-[#C084FC]/30"
          >
            {tag} · {active}
          </button>
        ) : isCockpit ? (
          <button
            type="button"
            onClick={cycleTag}
            aria-label={`Change task category, current ${tag}`}
            className="font-mono text-[10px] uppercase text-[#F59E0B] transition-colors hover:text-[#FBBF24]"
          >
            MODE: {tag} · {active}
          </button>
        ) : undefined
      }
      onClose={onClose}
    >
      <form
        className={`flex flex-col ${
          isUtility || isBotanical || isSwiss
            ? ''
            : isCockpit
              ? 'gap-gutter-xs'
              : isKyoto
                ? 'gap-3'
                : 'gap-gutter-sm'
        }`}
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        {isBotanical && (
          <div className="mb-gutter-md flex items-center gap-gutter-xs">
            {TAGS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => onTagChange(option.value)}
                className={`rounded-full px-3 py-1 font-mono text-[11px] uppercase transition-colors ${
                  tag === option.value
                    ? 'bg-[#2F4F3E] text-[#F3F4EE]'
                    : 'bg-[#EDF1E9] text-[#4E6B58] hover:bg-[#E3EAE0]'
                }`}
              >
                {option.label} {activeByTag[option.value]}
              </button>
            ))}
          </div>
        )}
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
              isSwiss
                ? 'flex items-center border-b border-[#0A0A0A]'
                : isNothing
                ? 'flex items-center gap-2'
                : `flex items-center ${isCockpit || isCyberpunk ? 'gap-gutter-xs' : 'gap-gutter-sm'} ${
                    isUtility ? '-mx-gutter-md -mt-gutter-md border-b border-[#2B3129] bg-[#141713] p-gutter-md' : ''
                  }`
            }
          >
            <input
              type="text"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={
                isCyberpunk
                  ? 'INPUT_TASK...'
                  : isBotanical
                  ? 'Add a mindful task...'
                  : isSynth
                  ? 'REC NEW TASK...'
                  : isCockpit
                    ? 'ENTER DIRECTIVE...'
                    : 'Add task...'
              }
              maxLength={120}
              className={
                isSwiss
                  ? 'min-w-0 flex-1 rounded-none border-0 bg-white px-gutter-md py-3 font-body text-body-sm text-[#0A0A0A] placeholder:text-[#737373] focus:outline-none'
                  : isKyoto
                  ? 'flex-1 rounded-[6px] border border-[#2F352C] bg-[#141613] px-3 py-2 text-body-sm text-[#EAE6DF] placeholder:text-[#6E736B] focus:border-[#84A96C] focus:outline-none'
                  : isCyberpunk
                  ? 'flex-1 border border-[#FF1E56]/40 bg-[#09060A] px-3 py-2 font-mono text-body-sm text-white placeholder:text-[#7F3D57] focus:border-[#FFAC41] focus:outline-none'
                  : isBotanical
                  ? 'flex-1 rounded-full border border-[#D4DDD0] bg-[#F3F4EE] px-4 py-2.5 font-body text-body-sm text-[#1E2D24] placeholder:text-[#7D9183] focus:border-[#2F4F3E] focus:outline-none'
                  : isSynth
                  ? 'flex-1 rounded-sm border border-[#C5C1B8] bg-[#F5F4F0] px-3 py-2.5 font-mono text-body-sm text-[#1C1C1A] placeholder:text-[#787670] focus:border-[#FF5500] focus:outline-none'
                  : isCockpit
                  ? 'flex-1 rounded-none border border-[#232A27] bg-[#0B0E0D] px-3 py-2 font-mono text-body-sm text-white placeholder:text-[#4B5563] focus:border-[#F59E0B] focus:outline-none'
                  : isUtility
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
                isSwiss
                  ? 'flex shrink-0 items-center justify-center self-stretch bg-[#0A0A0A] px-5 font-mono text-label-sm font-medium uppercase text-white transition-colors hover:bg-[#171717] disabled:opacity-40'
                  : isKyoto
                  ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-[6px] bg-[#D96B43] text-[#141613] transition-colors hover:bg-[#C45E38] disabled:opacity-40'
                  : isCyberpunk
                  ? 'flex h-10 w-10 shrink-0 items-center justify-center bg-[#FFAC41] text-[#09060A] transition-colors hover:bg-[#FFC46B] disabled:opacity-40'
                  : isBotanical
                  ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#C97A5B] text-white transition-colors hover:bg-[#B86A4C] disabled:opacity-40'
                  : isSynth
                  ? 'te-key-orange flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FF5500] text-white transition-colors hover:bg-[#E64D00] disabled:opacity-40'
                  : isCockpit
                  ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#F59E0B] text-[#0B0E0D] transition-colors hover:bg-[#D98E0A] disabled:opacity-40'
                  : isUtility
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
              ) : isSwiss ? (
                'ADD'
              ) : (
                <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                  add
                </span>
              )}
            </button>
          </div>
        )}
        {isKyoto ? (
          <div className="flex flex-wrap items-center gap-2">
            {TAGS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => onTagChange(option.value)}
                className={`rounded-[6px] px-3 py-1 font-mono text-[11px] transition-colors ${
                  tag === option.value
                    ? 'border border-transparent bg-[#84A96C] font-medium text-[#141613]'
                    : 'border border-[#2F352C] bg-[#212520] text-[#B9B4AA] hover:text-[#EAE6DF]'
                }`}
              >
                {option.label} {activeByTag[option.value]}
              </button>
            ))}
          </div>
        ) : isCockpit ? null : isBotanical ? null : isSwiss ? (
          <div className="flex items-center gap-3 border-b border-[#0A0A0A] px-gutter-md py-2">
            {TAGS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => onTagChange(option.value)}
                className={`border px-2.5 py-1 font-mono text-[10px] uppercase transition-colors ${
                  tag === option.value
                    ? 'border-[#DC2626] bg-[#DC2626] text-white'
                    : 'border-[#0A0A0A] bg-white text-[#0A0A0A]'
                }`}
              >
                {option.label} {activeByTag[option.value]}
              </button>
            ))}
          </div>
        ) : isCyberpunk ? (
          <div className="flex items-center gap-2">
            {TAGS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => onTagChange(option.value)}
                className={`border px-3 py-1 font-mono text-[11px] uppercase tracking-wide transition-colors ${
                  tag === option.value
                    ? 'border-[#FF1E56] bg-[#FF1E56] font-bold text-white'
                    : 'border-[#FF1E56]/50 bg-transparent text-[#FFAC41] hover:border-[#FF1E56]'
                }`}
              >
                {option.label} {activeByTag[option.value]}
              </button>
            ))}
          </div>
        ) : isSynth ? (
          <div className="flex items-center gap-2">
            {TAGS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => onTagChange(option.value)}
                className={`rounded-sm px-3 py-1 font-mono text-[11px] uppercase transition-colors ${
                  tag === option.value
                    ? 'te-key-orange bg-[#FF5500] font-bold text-white'
                    : 'te-key border border-[#C5C1B8] bg-[#F5F4F0] text-[#4A4A45]'
                }`}
              >
                {option.label} {activeByTag[option.value]}
              </button>
            ))}
          </div>
        ) : isUtility ? (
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
                {option.label} {activeByTag[option.value]}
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
                  {option.label} {activeByTag[option.value]}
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
                {option.label} {activeByTag[option.value]}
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
                {option.label} {activeByTag[option.value]}
              </button>
            ))}
          </div>
        )}
      </form>

      <div
        className={`no-scrollbar flex flex-1 min-h-0 flex-col overflow-y-auto ${
          isSwiss
            ? 'divide-y divide-[#0A0A0A]'
            : isUtility
            ? '-mx-gutter-md divide-y divide-[#2B3129]'
            : isCockpit
              ? 'gap-gutter-xs'
              : isNothing
                ? 'gap-2.5'
                : 'gap-gutter-sm'
        }`}
      >
        {items.length === 0 && (
          <p
            className={
              isSwiss
                ? 'py-gutter-lg text-center font-body text-body-sm text-[#525252]'
                : isBotanical
                ? 'py-gutter-lg text-center font-body text-body-sm text-[#6B8F71]'
                : isSynth
                ? 'py-gutter-lg text-center font-mono text-[11px] uppercase text-[#787670]'
                : isCyberpunk
                ? 'py-gutter-lg text-center font-mono text-[11px] uppercase text-[#9D6B82]'
                : 'py-gutter-lg text-center font-body text-body-sm text-dark-on-surface-variant'
            }
          >
            Nothing here yet. Add a task above, or just say “add milk to my list” in Voice or Chat.
          </p>
        )}
        {orderedItems.map((item, index) => (
          <div
            key={item.id}
            className={
              isSwiss
                ? 'flex items-start gap-3 px-gutter-md py-4'
                : isBotanical
                ? 'flex items-start gap-3 rounded-[16px] bg-[#F3F4EE] p-3.5'
                : isSynth
                ? 'te-key flex items-start gap-3 rounded-sm border border-[#C5C1B8] bg-[#F5F4F0] p-3'
                : isCyberpunk
                ? `flex items-start gap-3 border-l-4 bg-[#1A0D18] p-3 ${
                    index % 2 === 0 ? 'border-[#FF1E56]' : 'border-[#FFAC41]'
                  }`
                : isCockpit
                ? `flex items-start gap-3 border-l-2 bg-[#161D1A] p-3 ${
                    index % 2 === 0 ? 'border-[#F59E0B]' : 'border-[#10B981]'
                  }`
                : isNothing
                ? 'flex items-start gap-3 rounded-xl border border-dashed border-white/[0.15] bg-[#161618] p-3.5'
                : isTerminal
                  ? 'flex items-start gap-2.5 border border-[#10B981]/20 bg-[#09130C] p-2.5'
                  : isEditorial
                    ? 'flex items-start gap-gutter-sm smoked-glass-subcard !border-0 rounded-md p-gutter-md'
                    : isKyoto
                    ? 'flex items-start gap-3 rounded-[6px] border border-[#2F352C] bg-[#212520] p-3'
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
                className={`mt-0.5 flex shrink-0 items-center justify-center border transition-colors ${
                  isSwiss
                    ? 'h-4 w-4 rounded-none'
                    : isKyoto
                    ? 'h-[18px] w-[18px] rounded-full'
                    : isCockpit || isCyberpunk
                    ? 'h-4 w-4 rounded-none'
                    : `h-5 w-5 ${
                        isUtility
                          ? 'rounded-none'
                          : isNothing || isNiagara || isEditorial || isSynth || isBotanical
                            ? 'rounded-full'
                            : 'rounded'
                      }`
                } ${
                  item.completed
                    ? isSwiss
                      ? 'border-[#0A0A0A] bg-[#DC2626] text-white'
                      : isKyoto
                      ? 'border-[#84A96C] bg-[#84A96C] text-[#141613]'
                      : isBotanical
                      ? 'border-[#2F4F3E] bg-[#2F4F3E] text-white'
                      : isSynth
                      ? 'border-[#FF5500] bg-[#FF5500] text-white'
                      : isCyberpunk
                      ? index % 2 === 0
                        ? 'border-[#FF1E56] bg-[#FF1E56] text-[#09060A]'
                        : 'border-[#FFAC41] bg-[#FFAC41] text-[#09060A]'
                      : isCockpit
                      ? `${COCKPIT_TAG[item.tag].border} ${COCKPIT_TAG[item.tag].bg} text-[#0B0E0D]`
                      : isUtility
                        ? 'border-[#84CC16] bg-[#84CC16] text-[#0A0E08]'
                        : isNothing
                          ? 'border-[#F4F4F0] bg-[#F4F4F0] text-[#0D0D0F]'
                          : isNiagara
                            ? 'border-[#86EFAC] bg-[#86EFAC] text-[#052E16]'
                            : 'border-dark-primary-container bg-dark-primary-container text-dark-on-primary-container'
                    : isSwiss
                      ? 'border-[#0A0A0A] bg-white text-transparent'
                      : isKyoto
                      ? 'border-[#6E736B] bg-transparent text-transparent'
                      : isBotanical
                      ? 'border-[#8CA693] bg-white text-transparent'
                      : isSynth
                      ? 'border-[#8C8980] bg-white text-transparent'
                      : isCyberpunk
                      ? index % 2 === 0
                        ? 'border-[#FF1E56] bg-transparent text-transparent'
                        : 'border-[#FFAC41] bg-transparent text-transparent'
                      : isCockpit
                      ? 'border-[#4B5563] bg-transparent text-transparent'
                      : isUtility
                        ? 'border-[#525D4F] bg-[#0D0F0C] text-transparent'
                        : isNothing
                          ? 'border-white/40 bg-transparent text-transparent'
                          : isNiagara
                            ? 'border-white/30 bg-transparent text-transparent'
                            : 'border-dark-outline bg-transparent text-transparent'
                }`}
              >
                <span
                  className={`material-symbols-outlined ${
                    isCockpit || isCyberpunk || isSwiss || isKyoto ? 'text-[12px]' : 'text-[16px]'
                  }`}
                  aria-hidden="true"
                >
                  check
                </span>
              </button>
            )}
            <div className="flex min-w-0 flex-1 flex-col gap-gutter-xs">
              <span
                className={
                  isSwiss
                    ? `font-body text-body-md font-medium text-[#0A0A0A] ${
                        item.completed ? 'line-through opacity-50' : ''
                      }`
                    : isBotanical
                    ? `font-body text-body-md text-[#1E2D24] ${
                        item.completed ? 'line-through opacity-50' : ''
                      }`
                    : isSynth
                    ? `font-body text-body-md font-medium text-[#1C1C1A] ${
                        item.completed ? 'line-through opacity-50' : ''
                      }`
                    : isCyberpunk
                    ? `font-headline text-body-md font-semibold text-white ${
                        item.completed ? 'line-through opacity-50' : ''
                      }`
                    : isCockpit
                    ? `font-body text-body-sm text-[#E5E7EB] ${
                        item.completed ? 'line-through opacity-50' : ''
                      }`
                    : isNothing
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
                  isSwiss
                    ? `font-mono text-[10px] uppercase ${
                        index % 2 === 0 ? 'text-[#DC2626]' : 'text-[#525252]'
                      }`
                    : isKyoto
                    ? `font-mono text-mono-xs uppercase ${
                        index % 2 === 0 ? 'text-[#D96B43]' : 'text-[#84A96C]'
                      }`
                    : isBotanical
                    ? `font-mono text-mono-xs uppercase ${
                        item.tag === 'today' ? 'text-[#4E6B58]' : 'text-[#C97A5B]'
                      }`
                    : isSynth
                    ? `font-mono text-[10px] font-bold uppercase ${
                        index % 2 === 0 ? 'text-[#FF5500]' : 'text-[#1C1C1A]'
                      }`
                    : isCyberpunk
                    ? `font-mono text-[11px] uppercase ${
                        index % 2 === 0 ? 'text-[#FFAC41]' : 'text-[#FF1E56]'
                      }`
                    : isCockpit
                    ? `font-mono text-[10px] uppercase ${
                        index % 2 === 0 ? 'text-[#10B981]' : 'text-[#F59E0B]'
                      }`
                    : isNothing
                      ? 'font-mono text-[10px] uppercase text-[#D71921]'
                      : isTerminal
                        ? `font-mono text-[10px] ${
                            item.tag === 'work' ? 'text-[#FBBF24]' : 'text-[#34D399]'
                          }`
                        : `font-mono text-label-sm uppercase ${TAG_TEXT[item.tag]}`
                }
              >
                {isSwiss
                  ? `${item.tag.toUpperCase()} · ${item.createdAt.slice(0, 10)}`
                  : isKyoto
                  ? item.tag.toUpperCase()
                  : isSynth
                  ? `${item.tag.toUpperCase()} • ${String(index + 1).padStart(2, '0')}`
                  : isCyberpunk
                    ? `TAG::${item.tag.toUpperCase()}`
                    : isCockpit
                    ? `${item.tag.toUpperCase()} // ${item.createdAt.slice(0, 10)}`
                    : isTerminal
                      ? `--tag=${item.tag.toUpperCase()}`
                      : item.tag}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onDelete(item.id)}
              aria-label={`Delete ${item.title}`}
              className={
                isSwiss
                  ? 'mt-0.5 text-[#525252] hover:text-[#DC2626]'
                  : isKyoto
                  ? 'mt-0.5 text-[#6E736B] transition-colors hover:text-[#D96B43]'
                  : isBotanical
                  ? 'mt-0.5 text-[#7D9183] hover:text-[#B91C1C]'
                  : isSynth
                  ? 'mt-0.5 text-[#8C8980] hover:text-[#DC2626]'
                  : isCyberpunk
                  ? 'mt-0.5 text-[#9D6B82] hover:text-[#FF1E56]'
                  : isCockpit
                  ? 'mt-0.5 text-[#6B7280] transition-colors hover:text-[#EF4444]'
                  : isNothing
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
