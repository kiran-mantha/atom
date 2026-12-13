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

function renderInline(line: string): ReactNode[] {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-dark-on-surface">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-dark-surface-container-lowest px-1 py-0.5 font-mono text-[12px] text-dark-primary"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function renderMarkdown(text: string): ReactNode {
  const lines = text.split(/\r?\n/);
  return (
    <div className="flex flex-col gap-1.5 font-body text-body-sm text-dark-on-surface">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-2" />;

        const hMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
        if (hMatch) {
          const level = hMatch[1].length;
          const cls =
            level === 1
              ? 'font-headline text-headline-md text-dark-primary'
              : level === 2
                ? 'font-title text-title-sm text-dark-primary'
                : 'font-label text-label-lg text-dark-on-surface';
          return (
            <div key={idx} className={cls}>
              {renderInline(hMatch[2])}
            </div>
          );
        }

        const bulletMatch = trimmed.match(/^[-*]\s+(.+)$/);
        if (bulletMatch) {
          return (
            <div key={idx} className="flex gap-2 pl-1">
              <span className="text-dark-secondary">•</span>
              <span className="flex-1">{renderInline(bulletMatch[1])}</span>
            </div>
          );
        }

        const numMatch = trimmed.match(/^(\d+\.)\s+(.+)$/);
        if (numMatch) {
          return (
            <div key={idx} className="flex gap-2 pl-1">
              <span className="font-mono text-mono-xs text-dark-secondary">{numMatch[1]}</span>
              <span className="flex-1">{renderInline(numMatch[2])}</span>
            </div>
          );
        }

        return <p key={idx}>{renderInline(line)}</p>;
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
        subtitle={formatStamp(activeNote.updatedAt) || 'Document'}
        onClose={onClose}
      >
        {/* Top bar: Back, Edit/Preview toggle, and Delete at top-right */}
        <div
          className={`flex items-center justify-between gap-gutter-sm pb-gutter-sm ${
            isUtility
              ? '-mx-gutter-md -mt-gutter-md border-b border-[#2B3129] bg-[#141713] p-gutter-md'
              : isNiagara
                ? 'border-b border-white/10'
                : 'border-b border-dark-outline-variant/60'
          }`}
        >
          <button
            type="button"
            onClick={() => setActiveId(null)}
            className={
              isUtility
                ? 'flex items-center gap-1 rounded-none border border-[#444D40] bg-[#2A3028] px-2.5 py-1.5 font-mono text-label-sm text-white'
                : isNiagara
                  ? 'flex items-center gap-1 rounded-lg border border-white/15 bg-[#0E1318] px-3 py-1.5 font-body text-body-sm text-[#CBD5E1]'
                  : 'glass-btn flex items-center gap-1 rounded-sm px-gutter-sm py-1.5 font-label text-label-sm text-dark-on-surface'
            }
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              arrow_back
            </span>
            All Notes
          </button>

          <div className="flex items-center gap-gutter-xs">
            <button
              type="button"
              onClick={() => setPreview((p) => !p)}
              className={
                isUtility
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
                isUtility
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
            isUtility
              ? 'rounded-none border border-[#384036] bg-[#0D0F0C] px-3 py-2 font-title text-title-sm text-white placeholder:text-[#6B7266] focus:border-[#84CC16] focus:outline-none'
              : isNiagara
                ? 'border-0 border-b border-white/15 bg-transparent px-0 py-2 font-title text-title-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#86EFAC] focus:outline-none'
                : 'recessed-glass-input rounded-sm px-gutter-md py-gutter-sm font-title text-title-sm text-dark-on-surface focus:border-dark-primary focus:outline-none'
          }
        />

        {preview ? (
          <div
            className={
              isUtility
                ? 'no-scrollbar flex-1 min-h-0 overflow-y-auto rounded-none border border-[#333A31] bg-[#0D0F0C] p-gutter-md'
                : isNiagara
                  ? 'no-scrollbar flex-1 min-h-0 overflow-y-auto py-2'
                  : 'smoked-glass-subcard no-scrollbar flex-1 min-h-0 overflow-y-auto rounded-sm p-gutter-md'
            }
          >
            {activeNote.content.trim() ? (
              renderMarkdown(activeNote.content)
            ) : (
              <p className="font-body text-body-sm text-dark-on-surface-variant">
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
              isUtility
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
      subtitle={`${notes.length} Document${notes.length === 1 ? '' : 's'} · Markdown`}
      onClose={onClose}
    >
      <div
        className={
          isUtility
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
            isUtility
              ? 'rounded-none border border-[#84CC16] bg-[#252D20] px-4 py-2 font-mono text-label-sm font-bold text-[#A3E635]'
              : isNiagara
                ? 'rounded-lg border border-[#86EFAC]/40 bg-[#0F1E16] px-4 py-2 font-body text-body-sm font-medium text-[#86EFAC]'
                : 'glass-btn rounded-sm px-gutter-md py-2 font-label text-label-sm font-semibold text-dark-primary'
          }
        >
          New note
        </button>
      </div>

      <div
        className={`no-scrollbar flex flex-1 min-h-0 flex-col overflow-y-auto ${
          isUtility ? '-mx-gutter-md divide-y divide-[#252A23]' : 'gap-gutter-sm'
        }`}
      >
        {notes.length === 0 && (
          <p className="py-gutter-lg text-center font-body text-body-sm text-dark-on-surface-variant">
            No notes yet. Tap New note to create a markdown document.
          </p>
        )}
        {notes.map((note) => (
          <button
            key={note.id}
            type="button"
            onClick={() => {
              setActiveId(note.id);
              setPreview(false);
            }}
            className={
              isUtility
                ? 'flex items-start justify-between gap-3 px-gutter-md py-3.5 text-left transition-colors hover:bg-[#181B17]'
                : 'smoked-glass-subcard flex items-start gap-gutter-sm rounded-sm p-gutter-md text-left transition-colors hover:border-dark-primary/40'
            }
          >
            {!isUtility && (
              <span
                className="material-symbols-outlined mt-0.5 text-title-sm text-dark-primary"
                aria-hidden="true"
              >
                description
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate font-title text-title-sm text-dark-on-surface">
                {note.title || 'Untitled Note'}
              </p>
              <span
                className={`block font-mono text-mono-xs uppercase ${
                  isUtility ? 'mt-1 text-[#EAB308]' : 'text-dark-on-surface-variant'
                }`}
              >
                {isUtility ? `MARKDOWN · ${formatStamp(note.updatedAt)}` : formatStamp(note.updatedAt)}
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
