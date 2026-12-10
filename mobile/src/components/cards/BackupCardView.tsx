import { useRef, useState } from 'react';
import type { AppData } from '../../lib/types';
import { CardShell } from './CardShell';

function formatStamp(iso?: string): string {
  if (!iso) return 'never';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'never';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

interface BackupCardViewProps {
  data: AppData;
  onExport: () => Promise<'shared' | 'downloaded'>;
  onImport: (file: File) => Promise<AppData>;
  onClose: () => void;
}

type Busy = 'export' | 'import' | null;

export function BackupCardView({ data, onExport, onImport, onClose }: BackupCardViewProps) {
  const [busy, setBusy] = useState<Busy>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const counts = {
    tasks: data.checklist.length,
    events: data.agenda.length,
    messages: data.sessions.reduce((sum, s) => sum + s.messages.length, 0),
    notes: data.notes.length
  };

  const exportNow = async () => {
    setBusy('export');
    setFailure(null);
    setNotice(null);
    try {
      const result = await onExport();
      setNotice(
        result === 'shared'
          ? 'Backup file created. Choose where to save it (Drive, Files, email…).'
          : 'Backup file downloaded.'
      );
    } catch (err) {
      setFailure(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setBusy(null);
    }
  };

  const importFile = async (file: File) => {
    setBusy('import');
    setFailure(null);
    setNotice(null);
    try {
      await onImport(file);
      setNotice(`Restored ${file.name}. Everything from the backup is now on this device.`);
    } catch (err) {
      setFailure(err instanceof Error ? err.message : 'That backup could not be read.');
    } finally {
      setBusy(null);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <CardShell
      icon="backup"
      tone="primary"
      title="Data & Backup"
      subtitle="On Device · Portable"
      onClose={onClose}
    >
      <div className="grid grid-cols-4 gap-gutter-xs">
        {[
          { label: 'Tasks', value: counts.tasks },
          { label: 'Events', value: counts.events },
          { label: 'Msgs', value: counts.messages },
          { label: 'Facts', value: counts.notes }
        ].map((stat) => (
          <div
            key={stat.label}
            className="smoked-glass-subcard flex flex-col items-center rounded-sm py-gutter-sm"
          >
            <span className="font-title text-title-md text-dark-on-surface">{stat.value}</span>
            <span className="font-mono text-mono-xs uppercase text-dark-on-surface-variant">
              {stat.label}
            </span>
          </div>
        ))}
      </div>

      <p className="font-body text-body-sm text-dark-on-surface-variant">
        Everything lives in this app's storage and is never uploaded to an ATOM server. Android can
        restore it after a reinstall, but an exported file is the only copy you fully control — export
        before uninstalling.
      </p>

      <div className="flex flex-col gap-gutter-sm">
        <button
          type="button"
          onClick={() => void exportNow()}
          disabled={busy !== null}
          className="flex w-full items-center justify-center gap-gutter-sm rounded-sm bg-dark-primary-container py-3 font-label text-label-lg font-semibold text-dark-on-primary-container disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
            ios_share
          </span>
          {busy === 'export' ? 'Preparing…' : 'Export Backup'}
        </button>

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy !== null}
          className="flex w-full items-center justify-center gap-gutter-sm rounded-sm border border-dark-outline-variant py-3 font-label text-label-lg text-dark-on-surface disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
            upload_file
          </span>
          {busy === 'import' ? 'Restoring…' : 'Restore From File'}
        </button>

        <input
          ref={inputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void importFile(file);
          }}
        />
      </div>

      {notice && (
        <p className="rounded-sm border border-success/40 bg-success/10 p-gutter-sm font-body text-body-sm text-success">
          {notice}
        </p>
      )}
      {failure && (
        <p className="rounded-sm border border-dark-error/40 bg-dark-error-container/20 p-gutter-sm font-body text-body-sm text-dark-error">
          {failure}
        </p>
      )}

      <div className="mt-auto flex flex-col gap-gutter-sm border-t border-dark-outline-variant/60 pt-gutter-md">
        <p className="font-mono text-mono-xs uppercase text-dark-on-surface-variant">
          Last export: {formatStamp(data.settings.lastBackupAt)}
        </p>
      </div>
    </CardShell>
  );
}
