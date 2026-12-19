import { useState, type ReactNode } from 'react';
import type { DocNote } from '../../lib/types';
import { CardShell } from './CardShell';

function formatStamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function renderInline(line: string, isNothing = false, isKyoto = false): ReactNode[] {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong
          key={idx}
          className={
            isKyoto
              ? 'font-semibold text-[#84A96C]'
              : isNothing
                ? 'font-semibold text-[#F4F4F0]'
                : 'font-semibold text-dark-on-surface'
          }
        >
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className={
            isKyoto
              ? 'rounded bg-[#141613] px-1 py-0.5 font-mono text-[12px] text-[#D96B43]'
              : isNothing
                ? 'rounded bg-[#0D0D0F] px-1 py-0.5 font-mono text-[12px] text-[#D71921]'
                : 'rounded bg-dark-surface-container-lowest px-1 py-0.5 font-mono text-[12px] text-dark-primary'
          }
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function renderMarkdown(text: string, isNothing = false, isKyoto = false): ReactNode {
  const lines = text.split(/\r?\n/);
  return (
    <div
      className={
        isKyoto
          ? 'flex flex-col gap-1.5 font-body text-body-sm text-[#EAE6DF]'
          : isNothing
            ? 'flex flex-col gap-1.5 font-body text-body-sm text-[#F4F4F0]'
            : 'flex flex-col gap-1.5 font-body text-body-sm text-dark-on-surface'
      }
    >
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-2" />;

        const hMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
        if (hMatch) {
          const level = hMatch[1].length;
          const cls = isKyoto
            ? level === 1
              ? 'font-headline text-headline-md text-[#EAE6DF]'
              : level === 2
                ? 'font-headline text-title-sm text-[#EAE6DF]'
                : 'font-mono text-[11px] uppercase tracking-wider text-[#B9B4AA]'
            : isNothing
              ? level === 1
                ? 'font-headline text-headline-md text-[#F4F4F0]'
                : level === 2
                  ? 'font-headline text-title-sm text-[#F4F4F0]'
                  : 'font-mono text-[11px] uppercase tracking-wider text-[#A1A1AA]'
              : level === 1
                ? 'font-headline text-headline-md text-dark-primary'
                : level === 2
                  ? 'font-title text-title-sm text-dark-primary'
                  : 'font-label text-label-lg text-dark-on-surface';
          return (
            <div key={idx} className={cls}>
              {renderInline(hMatch[2], isNothing, isKyoto)}
            </div>
          );
        }

        const bulletMatch = trimmed.match(/^[-*]\s+(.+)$/);
        if (bulletMatch) {
          return (
            <div key={idx} className="flex gap-2 pl-1">
              <span
                className={
                  isKyoto ? 'text-[#D96B43]' : isNothing ? 'text-[#D71921]' : 'text-dark-secondary'
                }
              >
                •
              </span>
              <span className="flex-1">{renderInline(bulletMatch[1], isNothing, isKyoto)}</span>
            </div>
          );
        }

        const numMatch = trimmed.match(/^(\d+\.)\s+(.+)$/);
        if (numMatch) {
          return (
            <div key={idx} className="flex gap-2 pl-1">
              <span
                className={
                  isKyoto
                    ? 'font-mono text-mono-xs text-[#D96B43]'
                    : isNothing
                      ? 'font-mono text-mono-xs text-[#D71921]'
                      : 'font-mono text-mono-xs text-dark-secondary'
                }
              >
                {numMatch[1]}
              </span>
              <span className="flex-1">{renderInline(numMatch[2], isNothing, isKyoto)}</span>
            </div>
          );
        }

        return <p key={idx}>{renderInline(line, isNothing, isKyoto)}</p>;
      })}
    </div>
  );
}

interface NotesCardViewProps {
  notes: DocNote[];
  onAdd: (title: string, content: string) => string;
  onUpdate: (id: string, title: string, content: string) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export function NotesCardView({
  notes,
  onAdd,
  onUpdate,
  onDelete,
  onClose
}: NotesCardViewProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);

  const activeNote = notes.find((n) => n.id === activeId) ?? null;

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

  const openNew = () => {
    const id = onAdd('', '');
    setActiveId(id);
    setPreview(false);
  };

  if (activeNote) {
    return (
      <CardShell
        icon="description"
        tone="primary"
        title="Notes"
        subtitle={
          isKyoto
            ? formatStamp(activeNote.updatedAt).toLowerCase() || 'document'
            : formatStamp(activeNote.updatedAt) || 'Document'
        }
        kyotoCard={isKyoto}
        minimalCockpit={isCockpit}
        minimalCockpitSubtitle={isCockpit}
        minimalBotanical={isBotanical}
        minimalBotanicalSubtitle={isBotanical}
        minimalCyberpunkSubtitle={isCyberpunk}
        swissFlush={isSwiss}
        swissEyebrow="04 / NOTES"
        swissStatLabel="MARKDOWN"
        swissStatValue={String(notes.length).padStart(2, '0')}
        onClose={onClose}
      >
        {/* Top bar: Back, Edit/Preview toggle, and Delete at top-right */}
        <div
          className={
            isSwiss
              ? 'flex items-center justify-between gap-gutter-sm border-b border-[#0A0A0A] px-gutter-md py-3'
              : isKyoto
              ? 'flex items-center justify-between gap-gutter-sm border-b border-[#2F352C] pb-gutter-sm'
              : isCyberpunk
              ? 'flex items-center justify-between gap-gutter-sm border-b border-[#FF1E56]/30 pb-gutter-sm'
              : isBotanical
              ? 'flex items-center justify-between gap-gutter-sm border-b border-[#DCE2D6] pb-gutter-sm'
              : isSynth
              ? 'flex items-center justify-between gap-gutter-sm border-b border-[#C5C1B8] pb-gutter-sm'
              : isNothing
              ? 'flex items-center justify-between gap-2 border-b border-white/[0.10] pb-3'
              : `flex items-center justify-between gap-gutter-sm pb-gutter-sm ${
                  isUtility
                    ? '-mx-gutter-md -mt-gutter-md border-b border-[#2B3129] bg-[#141713] p-gutter-md'
                    : isCockpit
                      ? 'border-b border-[#232A27]'
                      : isNiagara
                        ? 'border-b border-white/10'
                        : 'border-b border-dark-outline-variant/60'
                }`
          }
        >
          <button
            type="button"
            onClick={() => setActiveId(null)}
            className={
              isSwiss
                ? 'inline-flex items-center gap-1 bg-[#0A0A0A] px-2.5 py-1.5 font-mono text-[10px] uppercase text-white transition-colors hover:bg-[#171717]'
                : isKyoto
                ? 'inline-flex items-center gap-1 rounded-[6px] border border-[#2F352C] bg-[#141613] px-3 py-1.5 font-mono text-[11px] text-[#B9B4AA] transition-colors hover:text-[#EAE6DF]'
                : isCyberpunk
                ? 'flex items-center gap-1 border border-[#FF1E56]/40 bg-[#09060A] px-2.5 py-1.5 font-mono text-[10px] uppercase text-[#FFAC41] transition-colors hover:border-[#FFAC41]'
                : isBotanical
                ? 'inline-flex items-center gap-1 rounded-full border border-[#D4DDD0] bg-[#F3F4EE] px-3 py-1.5 font-body text-body-sm text-[#2F4F3E] transition-colors hover:border-[#2F4F3E]'
                : isSynth
                ? 'te-key flex items-center gap-1 rounded-sm border border-[#C5C1B8] bg-[#F5F4F0] px-3 py-1.5 font-mono text-[10px] uppercase text-[#1C1C1A]'
                : isNothing
                ? 'flex items-center gap-1 rounded-full border border-white/[0.15] px-3 py-1.5 font-mono text-[10px] uppercase text-[#A1A1AA]'
                : isCockpit
                  ? 'flex items-center gap-1 rounded-none border border-[#232A27] bg-[#161D1A] px-2.5 py-1.5 font-mono text-[10px] uppercase text-[#F59E0B] transition-colors hover:border-[#F59E0B]/60 hover:text-[#FBBF24]'
                : isUtility
                  ? 'flex items-center gap-1 rounded-none border border-[#444D40] bg-[#2A3028] px-2.5 py-1.5 font-mono text-label-sm text-white'
                  : isNiagara
                    ? 'flex items-center gap-1 rounded-lg border border-white/15 bg-[#0E1318] px-3 py-1.5 font-body text-body-sm text-[#CBD5E1]'
                    : 'glass-btn flex items-center gap-1 rounded-sm px-gutter-sm py-1.5 font-label text-label-sm text-dark-on-surface'
            }
          >
            <span
              className={`material-symbols-outlined text-[16px] ${
                isCyberpunk ? 'text-[#FFAC41]' : isCockpit ? 'text-[#F59E0B]' : ''
              }`}
              aria-hidden="true"
            >
              arrow_back
            </span>
            All Notes
          </button>

          <div className="flex items-center gap-gutter-xs">
            <button
              type="button"
              onClick={() => setPreview((p) => !p)}
              className={
                isSwiss
                  ? 'bg-[#DC2626] px-2.5 py-1.5 font-mono text-[10px] uppercase text-white transition-colors hover:bg-[#B91C1C]'
                  : isKyoto
                  ? 'rounded-[6px] bg-[#84A96C] px-3 py-1.5 font-mono text-[11px] font-medium text-[#141613] transition-colors hover:bg-[#93B87B]'
                  : isCyberpunk
                  ? 'border border-[#FFAC41]/60 bg-[#FFAC41]/15 px-2.5 py-1.5 font-mono text-[10px] uppercase text-[#FFAC41] transition-colors hover:bg-[#FFAC41]/25'
                  : isBotanical
                  ? 'rounded-full bg-[#2F4F3E] px-3.5 py-2 font-body text-body-sm font-medium text-[#F3F4EE] transition-colors hover:bg-[#254031]'
                  : isSynth
                  ? 'te-key-orange rounded-sm bg-[#FF5500] px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-white'
                  : isNothing
                  ? 'rounded-full border border-white/[0.15] bg-[#27272A] px-3 py-1.5 font-mono text-[10px] uppercase text-[#F4F4F0]'
                  : isCockpit
                    ? 'rounded-none border border-[#F59E0B]/50 bg-[#F59E0B]/15 px-2.5 py-1.5 font-mono text-[10px] uppercase text-[#F59E0B] transition-colors hover:bg-[#F59E0B]/25'
                  : isUtility
                    ? 'rounded-none border border-[#84CC16] bg-[#252D20] px-3 py-1.5 font-mono text-label-sm font-bold text-[#A3E635]'
                    : isNiagara
                      ? 'rounded-lg border border-[#86EFAC]/40 bg-[#0F1E16] px-3 py-1.5 font-body text-body-sm font-medium text-[#86EFAC]'
                      : 'glass-btn rounded-sm px-gutter-sm py-1.5 font-label text-label-sm text-dark-primary'
              }
            >
              {preview ? 'Edit' : 'Preview'}
            </button>
            <button
              type="button"
              onClick={() => {
                onDelete(activeNote.id);
                setActiveId(null);
              }}
              aria-label="Delete note"
              className={
                isSwiss
                  ? 'flex h-8 w-8 items-center justify-center border border-[#0A0A0A] bg-white text-[#525252] transition-colors hover:text-[#DC2626]'
                  : isKyoto
                  ? 'flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#2F352C] bg-[#141613] text-[#8B877E] transition-colors hover:text-[#F87171]'
                  : isCyberpunk
                  ? 'flex h-8 w-8 items-center justify-center border border-[#FF1E56]/40 bg-[#09060A] text-[#9D6B82] transition-colors hover:text-[#FF1E56]'
                  : isBotanical
                  ? 'flex h-9 w-9 items-center justify-center rounded-full border border-[#DCE2D6] bg-[#F3F4EE] text-[#7D9183] transition-colors hover:text-[#B91C1C]'
                  : isSynth
                  ? 'flex h-8 w-8 items-center justify-center rounded-sm border border-[#C5C1B8] bg-[#F5F4F0] text-[#8C8980] transition-colors hover:text-[#DC2626]'
                  : isNothing
                  ? 'flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.10] text-[#71717A] transition-colors hover:text-[#D71921]'
                  : isCockpit
                    ? 'flex h-8 w-8 items-center justify-center rounded-none border border-[#232A27] bg-[#161D1A] text-[#9CA3AF] transition-colors hover:text-[#EF4444]'
                  : isUtility
                    ? 'flex h-8 w-8 items-center justify-center rounded-none border border-[#333A31] bg-[#181B17] text-dark-error'
                    : isNiagara
                      ? 'flex h-8 w-8 items-center justify-center rounded-full text-[#94A3B8] hover:text-dark-error'
                      : 'smoked-glass-subcard flex h-8 w-8 items-center justify-center rounded-sm text-dark-error transition-colors hover:bg-dark-error-container/40'
              }
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                delete
              </span>
            </button>
          </div>
        </div>

        <input
          type="text"
          value={activeNote.title}
          onChange={(e) => onUpdate(activeNote.id, e.target.value, activeNote.content)}
          placeholder="Title..."
          className={
            isSwiss
              ? 'w-full border-b border-[#0A0A0A] bg-white px-gutter-md py-3 font-body text-body-md font-medium text-[#0A0A0A] placeholder:text-[#737373] focus:outline-none'
              : isKyoto
              ? 'w-full rounded-[6px] border border-[#2F352C] bg-[#141613] px-3 py-2 font-body text-body-md text-[#EAE6DF] placeholder:text-[#6E736B] focus:border-[#84A96C] focus:outline-none'
              : isCyberpunk
              ? 'border border-[#FF1E56]/40 bg-[#09060A] px-3 py-2 font-mono text-body-sm text-white placeholder:text-[#7F3D57] focus:border-[#FFAC41] focus:outline-none'
              : isBotanical
              ? 'rounded-full border border-[#D4DDD0] bg-[#F3F4EE] px-4 py-2.5 font-body text-body-sm text-[#1E2D24] placeholder:text-[#7D9183] focus:border-[#2F4F3E] focus:outline-none'
              : isSynth
              ? 'rounded-sm border border-[#C5C1B8] bg-[#F5F4F0] px-3 py-2.5 font-mono text-body-sm text-[#1C1C1A] placeholder:text-[#787670] focus:border-[#FF5500] focus:outline-none'
              : isNothing
              ? 'rounded-xl border border-white/[0.15] bg-[#0D0D0F] px-3.5 py-2.5 font-body text-title-sm text-[#F4F4F0] placeholder:text-[#71717A] focus:border-[#D71921] focus:outline-none'
              : isCockpit
                ? 'rounded-none border border-[#232A27] bg-[#0B0E0D] px-3 py-2 font-headline text-title-sm text-white placeholder:text-[#4B5563] focus:border-[#F59E0B] focus:outline-none'
              : isUtility
                ? 'rounded-none border border-[#384036] bg-[#0D0F0C] px-3 py-2 font-title text-title-sm text-white placeholder:text-[#6B7266] focus:border-[#84CC16] focus:outline-none'
                : isNiagara
                  ? 'border-0 border-b border-white/15 bg-transparent px-0 py-2 font-title text-title-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#86EFAC] focus:outline-none'
                  : 'recessed-glass-input rounded-sm px-gutter-md py-gutter-sm font-title text-title-sm text-dark-on-surface focus:border-dark-primary focus:outline-none'
          }
        />

        {preview ? (
          <div
            className={
              isSwiss
                ? 'no-scrollbar flex-1 min-h-0 overflow-y-auto bg-white px-gutter-md py-3'
                : isKyoto
                ? 'no-scrollbar flex-1 min-h-0 overflow-y-auto rounded-[6px] border border-[#2F352C] bg-[#212520] p-gutter-md'
                : isCyberpunk
                ? 'no-scrollbar flex-1 min-h-0 overflow-y-auto border border-[#FF1E56]/30 bg-[#09060A] p-gutter-md'
                : isBotanical
                ? 'no-scrollbar flex-1 min-h-0 overflow-y-auto rounded-[16px] border border-[#DCE2D6] bg-[#F3F4EE] p-gutter-md'
                : isSynth
                ? 'te-key no-scrollbar flex-1 min-h-0 overflow-y-auto rounded-sm border border-[#C5C1B8] bg-[#F5F4F0] p-gutter-md'
                : isNothing
                ? 'no-scrollbar flex-1 min-h-0 overflow-y-auto rounded-xl border border-dashed border-white/[0.15] bg-[#161618] p-3.5'
                : isCockpit
                  ? 'no-scrollbar flex-1 min-h-0 overflow-y-auto rounded-none border border-[#232A27] bg-[#0B0E0D] p-gutter-md'
                : isUtility
                  ? 'no-scrollbar flex-1 min-h-0 overflow-y-auto rounded-none border border-[#333A31] bg-[#0D0F0C] p-gutter-md'
                  : isNiagara
                    ? 'no-scrollbar flex-1 min-h-0 overflow-y-auto py-2'
                    : 'smoked-glass-subcard no-scrollbar flex-1 min-h-0 overflow-y-auto rounded-sm p-gutter-md'
            }
          >
            {activeNote.content.trim() ? (
              renderMarkdown(activeNote.content, isNothing, isKyoto)
            ) : (
              <p
                className={
                  isSwiss
                    ? 'font-body text-body-sm text-[#525252]'
                    : isKyoto
                    ? 'font-body text-body-sm text-[#8B877E]'
                    : isCyberpunk
                    ? 'font-mono text-body-sm text-[#9D6B82]'
                    : isBotanical
                    ? 'font-body text-body-sm text-[#4E6B58]'
                    : isNothing
                    ? 'font-body text-body-sm text-[#71717A]'
                    : 'font-body text-body-sm text-dark-on-surface-variant'
                }
              >
                Nothing to preview yet.
              </p>
            )}
          </div>
        ) : (
          <textarea
            value={activeNote.content}
            onChange={(e) => onUpdate(activeNote.id, activeNote.title, e.target.value)}
            placeholder="Write your note..."
            className={
              isSwiss
                ? 'no-scrollbar flex-1 min-h-0 w-full resize-none border-0 bg-white px-gutter-md py-3 font-body text-body-sm text-[#0A0A0A] placeholder:text-[#737373] focus:outline-none'
                : isKyoto
                ? 'no-scrollbar flex-1 min-h-0 w-full resize-none rounded-[6px] border border-[#2F352C] bg-[#212520] p-gutter-md font-body text-body-sm text-[#EAE6DF] placeholder:text-[#6E736B] focus:border-[#84A96C] focus:outline-none'
                : isCyberpunk
                ? 'no-scrollbar flex-1 min-h-0 w-full resize-none border border-[#FF1E56]/30 bg-[#09060A] p-gutter-md font-mono text-body-sm text-white placeholder:text-[#7F3D57] focus:border-[#FFAC41] focus:outline-none'
                : isBotanical
                ? 'no-scrollbar flex-1 min-h-0 w-full resize-none rounded-[16px] border border-[#DCE2D6] bg-[#F3F4EE] p-gutter-md font-body text-body-sm text-[#1E2D24] placeholder:text-[#7D9183] focus:border-[#2F4F3E] focus:outline-none'
                : isSynth
                ? 'no-scrollbar flex-1 min-h-0 w-full resize-none rounded-sm border border-[#C5C1B8] bg-[#F5F4F0] p-gutter-md font-mono text-body-sm text-[#1C1C1A] placeholder:text-[#787670] focus:border-[#FF5500] focus:outline-none'
                : isNothing
                ? 'no-scrollbar flex-1 min-h-0 w-full resize-none rounded-xl border border-dashed border-white/[0.15] bg-[#161618] p-3.5 font-body text-body-sm text-[#F4F4F0] placeholder:text-[#71717A] focus:border-[#D71921] focus:outline-none'
                : isCockpit
                  ? 'no-scrollbar flex-1 min-h-0 w-full resize-none rounded-none border border-[#232A27] bg-[#0B0E0D] p-gutter-md font-mono text-body-sm text-white placeholder:text-[#4B5563] focus:border-[#F59E0B] focus:outline-none'
                : isUtility
                  ? 'no-scrollbar flex-1 min-h-0 w-full resize-none rounded-none border border-[#384036] bg-[#0D0F0C] p-gutter-md font-body text-body-sm text-white placeholder:text-[#6B7266] focus:border-[#84CC16] focus:outline-none'
                  : isNiagara
                    ? 'no-scrollbar flex-1 min-h-0 w-full resize-none border-0 bg-transparent px-0 py-2 font-body text-body-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none'
                    : 'recessed-glass-input no-scrollbar flex-1 min-h-0 w-full resize-none rounded-sm p-gutter-md font-body text-body-sm text-dark-on-surface focus:border-dark-primary focus:outline-none'
            }
          />
        )}
      </CardShell>
    );
  }

  return (
    <CardShell
      icon="description"
      tone="primary"
      title="Notes"
      subtitle={
        isTerminal
          ? `${notes.length}_DOCS`
          : isCyberpunk
            ? `${notes.length} DOCUMENTS // MARKDOWN`
            : isCockpit
              ? `${notes.length} DOCUMENTS // MARKDOWN`
              : isKyoto
              ? `${notes.length} ${notes.length === 1 ? 'document' : 'documents'} · markdown`
              : `${notes.length} Document${notes.length === 1 ? '' : 's'} · Markdown`
      }
      kyotoCard={isKyoto}
      minimalEditorial={isEditorial}
      minimalEditorialSubtitle={isEditorial}
      minimalCockpit={isCockpit}
      minimalCockpitSubtitle={isCockpit}
      minimalBotanical={isBotanical}
      minimalBotanicalSubtitle={isBotanical}
      minimalCyberpunkSubtitle={isCyberpunk}
      swissFlush={isSwiss}
      swissEyebrow="04 / NOTES"
      swissStatLabel="MARKDOWN"
      swissStatValue={String(notes.length).padStart(2, '0')}
      synthBadge={
        isSynth ? (
          <div className="shrink-0 rounded-sm border border-[#44443E] bg-[#2C2C28] px-3 py-1 font-mono text-headline-md text-[#FF5500]">
            {String(notes.length).padStart(2, '0')}
          </div>
        ) : undefined
      }
      headerRight={
        isKyoto ? (
          <button
            type="button"
            onClick={openNew}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-[6px] bg-[#84A96C] px-3.5 py-2 font-body text-body-sm font-medium text-[#141613] transition-colors hover:bg-[#93B87B]"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              add
            </span>
            <span>New note</span>
          </button>
        ) : isCyberpunk ? (
          <button
            type="button"
            onClick={openNew}
            className="inline-flex shrink-0 items-center gap-1 bg-[#FFAC41] px-3 py-1.5 font-mono text-[11px] font-bold text-[#09060A] transition-colors hover:bg-[#FFC46B]"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              add
            </span>
            <span>NEW NOTE</span>
          </button>
        ) : isBotanical ? (
          <button
            type="button"
            onClick={openNew}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#2F4F3E] px-3.5 py-2 font-body text-body-sm font-medium text-[#F3F4EE] transition-colors hover:bg-[#254031]"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              add
            </span>
            <span>New note</span>
          </button>
        ) : isCockpit ? (
          <button
            type="button"
            onClick={openNew}
            className="inline-flex shrink-0 items-center gap-1 rounded-none bg-[#F59E0B] px-3 py-1.5 font-mono text-[11px] font-bold text-[#0B0E0D] transition-colors hover:bg-[#D98E0A]"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              add
            </span>
            <span>NEW NOTE</span>
          </button>
        ) : isSpatial ? (
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#C084FC] px-3.5 py-2 font-body text-body-sm font-medium text-[#1E0B36] transition-opacity hover:opacity-90"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              add
            </span>
            <span>New note</span>
          </button>
        ) : isEditorial ? (
          <button
            type="button"
            onClick={openNew}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[#D4A373] px-3.5 py-2 font-body text-body-sm font-medium text-[#161311] transition-colors hover:bg-[#E0B184]"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              add
            </span>
            <span>New note</span>
          </button>
        ) : undefined
      }
      onClose={onClose}
    >
      {!isSpatial && !isEditorial && !isCockpit && !isBotanical && !isCyberpunk && !isKyoto && (
        <div
          className={
            isSwiss
              ? 'border-b border-[#0A0A0A] px-gutter-md py-3'
              : isSynth
              ? 'flex items-center'
              : isTerminal
              ? 'flex items-center'
              : isUtility
                ? '-mx-gutter-md -mt-gutter-md flex items-center border-b border-[#2B3129] bg-[#141713] p-gutter-md'
                : isNiagara
                  ? 'border-b border-white/10 pb-gutter-sm'
                  : 'flex items-center justify-between border-b border-dark-outline-variant/60 pb-gutter-sm'
          }
        >
          <button
            type="button"
            onClick={openNew}
            className={
              isSwiss
                ? 'inline-flex items-center gap-1.5 bg-[#0A0A0A] px-4 py-2 font-mono text-[11px] uppercase text-white transition-colors hover:bg-[#171717]'
                : isSynth
                ? 'te-key-orange inline-flex items-center gap-1.5 rounded-sm bg-[#FF5500] px-4 py-2 font-mono text-[11px] font-bold text-white transition-opacity hover:opacity-90'
                : isTerminal
                ? 'bg-[#34D399] px-3 py-1.5 font-mono text-[11px] font-bold text-[#042F21] transition-opacity hover:opacity-90'
                : isEink
                  ? 'rounded-xl border border-[#C6BEB0] bg-[#E7E1D4] px-4 py-2 font-body text-[13px] font-medium text-[#1C1917]'
                  : isUtility
                  ? 'rounded-none border border-[#84CC16] bg-[#252D20] px-4 py-2 font-mono text-label-sm font-bold text-[#A3E635]'
                  : isNiagara
                    ? 'rounded-lg border border-[#86EFAC]/40 bg-[#0F1E16] px-4 py-2 font-body text-body-sm font-medium text-[#86EFAC]'
                    : isBrutalist
                      ? 'glass-btn inline-flex items-center gap-1.5 rounded-sm px-gutter-md py-2 font-body text-[13px] font-bold text-dark-primary'
                      : 'glass-btn inline-flex items-center gap-1.5 rounded-sm px-gutter-md py-2 font-label text-label-sm font-semibold text-dark-primary'
            }
          >
            {isTerminal ? (
              '+ NEW_NOTE.MD'
            ) : (
              <>
                {(isBrutalist || isSynth || isSwiss) && (
                  <span
                    className={`material-symbols-outlined ${
                      isSwiss || isSynth ? 'text-[16px]' : 'text-[18px]'
                    }`}
                    aria-hidden="true"
                  >
                    add
                  </span>
                )}
                <span>{isSynth || isSwiss ? 'NEW NOTE' : 'New note'}</span>
              </>
            )}
          </button>
        </div>
      )}

      <div
        className={`no-scrollbar flex flex-1 min-h-0 flex-col overflow-y-auto ${
          isSwiss
            ? 'divide-y divide-[#0A0A0A]'
            : isUtility
            ? '-mx-gutter-md divide-y divide-[#252A23]'
            : isCockpit
              ? 'gap-gutter-xs'
              : 'gap-gutter-sm'
        }`}
      >
        {notes.length === 0 &&
          (isSwiss ? (
            <div className="flex flex-1 min-h-[260px] flex-col items-center justify-center gap-3 px-6 text-center">
              <div className="flex h-12 w-12 items-center justify-center border border-[#0A0A0A] text-[#DC2626]">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  description
                </span>
              </div>
              <p className="max-w-[240px] font-body text-body-sm text-[#525252]">
                No notes yet. Tap New note to create a markdown document.
              </p>
            </div>
          ) : isKyoto ? (
            <div className="flex flex-1 min-h-[260px] flex-col items-center justify-center gap-3 px-4 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#2F352C] bg-[#212520] text-[#84A96C]">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  description
                </span>
              </div>
              <p className="max-w-[240px] font-body text-body-sm text-[#8B877E]">
                No notes yet. Tap New note to create a markdown document.
              </p>
            </div>
          ) : isCyberpunk ? (
            <div className="flex flex-1 min-h-[260px] flex-col items-center justify-center gap-3 border border-dashed border-[#FF1E56]/30 bg-[#09060A] px-4 text-center">
              <span className="material-symbols-outlined text-title-md text-[#FF1E56]" aria-hidden="true">
                description
              </span>
              <p className="max-w-[240px] font-mono text-body-sm text-[#9D6B82]">
                No notes yet. Tap NEW NOTE to create a markdown document.
              </p>
            </div>
          ) : isBotanical ? (
            <div className="flex flex-1 min-h-[260px] flex-col items-center justify-center gap-3 px-4 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#DDE6DA] text-[#2F4F3E]">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  description
                </span>
              </div>
              <p className="max-w-[240px] font-body text-body-sm text-[#4E6B58]">
                No notes yet. Tap New note to create a markdown document.
              </p>
            </div>
          ) : isSynth ? (
            <div className="flex flex-1 min-h-[260px] flex-col items-center justify-center gap-3 rounded-md border border-[#C5C1B8] bg-[#F5F4F0] px-4 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#C5C1B8] bg-[#DCD9D2] text-[#1C1C1A]">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  description
                </span>
              </div>
              <p className="max-w-[240px] font-mono text-body-sm text-[#52524D]">
                No notes yet. Tap NEW NOTE to create a markdown document.
              </p>
            </div>
          ) : isCockpit ? (
            <div className="flex flex-1 min-h-[260px] flex-col items-center justify-center gap-3 rounded-none border border-dashed border-[#232A27] bg-[#0B0E0D] px-4 text-center">
              <span
                className="material-symbols-outlined text-title-md text-[#F59E0B]"
                aria-hidden="true"
              >
                description
              </span>
              <p className="max-w-[240px] font-mono text-body-sm text-[#9CA3AF]">
                No notes yet. Tap NEW NOTE to create a markdown document.
              </p>
            </div>
          ) : isBrutalist ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#111111] bg-[#ECFCCB]">
                <span className="material-symbols-outlined text-title-md text-[#111111]" aria-hidden="true">
                  description
                </span>
              </div>
              <p className="max-w-[240px] font-body text-body-sm text-[#52525B]">
                No notes yet. Tap New note to create a markdown document.
              </p>
            </div>
          ) : isSpatial ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#C084FC]/40 bg-[#C084FC]/15 text-[#E9D5FF]">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  description
                </span>
              </div>
              <p className="max-w-[240px] font-body text-body-sm text-[#C4B5FD]">
                No notes yet. Tap New note to create a markdown document.
              </p>
            </div>
          ) : isTerminal ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 border border-dashed border-[#10B981]/25 bg-[#030604] px-4 text-center">
              <span className="font-mono text-title-sm font-bold text-[#34D399]">[EMPTY_DIR]</span>
              <p className="max-w-[260px] font-mono text-[11px] text-[#34D399]/80">
                No markdown documents found. Run + NEW_NOTE.MD to create one.
              </p>
            </div>
          ) : isEditorial ? (
            <div className="flex flex-1 min-h-[260px] flex-col items-center justify-center gap-3 px-4 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#382F29] bg-[#26201C] text-[#D4A373]">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  description
                </span>
              </div>
              <p className="max-w-[240px] font-body text-body-sm text-[#A89B8E]">
                No notes yet. Tap New note to create a markdown document.
              </p>
            </div>
          ) : (
            <p className="py-gutter-lg text-center font-body text-body-sm text-dark-on-surface-variant">
              No notes yet. Tap New note to create a markdown document.
            </p>
          ))}
        {notes.map((note, idx) => (
          <button
            key={note.id}
            type="button"
            onClick={() => {
              setActiveId(note.id);
              setPreview(note.content.trim().length > 0);
            }}
            className={
              isSwiss
                ? 'flex items-start gap-3 px-gutter-md py-4 text-left'
                : isKyoto
                ? 'flex items-start gap-3 rounded-[6px] border border-[#2F352C] bg-[#212520] p-3 text-left transition-colors hover:border-[#84A96C]/60'
                : isCyberpunk
                ? `flex items-start gap-3 border-l-4 bg-[#1A0D18] p-3 text-left transition-colors ${
                    idx % 2 === 0 ? 'border-[#FF1E56]' : 'border-[#FFAC41]'
                  }`
                : isBotanical
                ? 'flex items-start gap-3 rounded-[16px] bg-[#F3F4EE] p-3.5 text-left transition-colors hover:bg-[#EDF1E9]'
                : isSynth
                ? 'te-key flex items-start gap-3 rounded-sm border border-[#C5C1B8] bg-[#F5F4F0] p-3 text-left transition-colors hover:border-[#FF5500]'
                : isCockpit
                ? 'flex items-start gap-3 rounded-none border-l-2 border-[#F59E0B] bg-[#161D1A] p-3 text-left transition-colors hover:border-[#FBBF24]'
                : isUtility
                ? 'flex items-start justify-between gap-3 px-gutter-md py-3.5 text-left transition-colors hover:bg-[#181B17]'
                : 'smoked-glass-subcard flex items-start gap-gutter-sm rounded-sm p-gutter-md text-left transition-colors hover:border-dark-primary/40'
            }
          >
            {!isUtility && !isSwiss && (
              <span
                className={`material-symbols-outlined mt-0.5 text-title-sm ${
                  isKyoto
                    ? 'text-[#84A96C]'
                    : isCyberpunk
                    ? idx % 2 === 0
                      ? 'text-[#FFAC41]'
                      : 'text-[#FF1E56]'
                    : isBotanical
                    ? 'text-[#C97A5B]'
                    : isSynth
                    ? 'text-[#FF5500]'
                    : isCockpit
                      ? 'text-[#F59E0B]'
                      : 'text-dark-primary'
                }`}
                aria-hidden="true"
              >
                description
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p
                className={`truncate ${
                  isSwiss
                    ? 'font-body text-body-md font-medium text-[#0A0A0A]'
                    : isKyoto
                    ? 'font-body text-body-md text-[#EAE6DF]'
                    : isCyberpunk
                    ? 'font-headline text-body-md font-semibold text-white'
                    : isBotanical
                    ? 'font-body text-body-md text-[#1E2D24]'
                    : isSynth
                    ? 'font-body text-body-md font-medium text-[#1C1C1A]'
                    : isCockpit
                    ? 'font-body text-body-sm text-[#E5E7EB]'
                    : 'font-title text-title-sm text-dark-on-surface'
                }`}
              >
                {note.title || 'Untitled Note'}
              </p>
              <span
                className={`block font-mono ${isKyoto ? '' : 'uppercase'} ${
                  isSwiss
                    ? `text-[10px] ${idx % 2 === 0 ? 'text-[#DC2626]' : 'text-[#525252]'}`
                    : isKyoto
                    ? 'text-mono-xs text-[#84A96C]'
                    : isCyberpunk
                    ? `text-[11px] ${idx % 2 === 0 ? 'text-[#FF1E56]' : 'text-[#FFAC41]'}`
                    : isBotanical
                    ? 'text-mono-xs text-[#4E6B58]'
                    : isSynth
                    ? `text-[10px] font-bold ${
                        idx % 2 === 0 ? 'text-[#FF5500]' : 'text-[#1C1C1A]'
                      }`
                    : isCockpit
                    ? 'text-[10px] text-[#6B7280]'
                    : `text-mono-xs ${isUtility ? 'mt-1 text-[#EAB308]' : 'text-dark-on-surface-variant'}`
                }`}
              >
                {isSwiss
                  ? `MARKDOWN · ${formatStamp(note.updatedAt)}`
                  : isKyoto
                  ? formatStamp(note.updatedAt).toLowerCase()
                  : isUtility
                    ? `MARKDOWN · ${formatStamp(note.updatedAt)}`
                    : formatStamp(note.updatedAt)}
              </span>
            </div>
            {isUtility && (
              <span
                className="material-symbols-outlined mt-0.5 shrink-0 text-title-sm text-[#84CC16]"
                aria-hidden="true"
              >
                edit_note
              </span>
            )}
          </button>
        ))}
      </div>
    </CardShell>
  );
}
