import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { normalizeAppData } from './data';
import type { AppData, BackupFile } from './types';

export function buildBackup(data: AppData): BackupFile {
  return {
    app: 'atom-mobile',
    version: 1,
    exportedAt: new Date().toISOString(),
    data: {
      ...data,
      settings: {
        ...data.settings,
        apiKey: ''
      }
    }
  };
}

export function serializeBackup(data: AppData): string {
  return JSON.stringify(buildBackup(data), null, 2);
}

/** Parses a backup file, accepting either the wrapper or a bare data object. */
export function parseBackup(json: string): AppData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error('That file is not valid JSON.');
  }
  const candidate =
    parsed && typeof parsed === 'object' && 'data' in (parsed as Record<string, unknown>)
      ? (parsed as Record<string, unknown>).data
      : parsed;
  const data = normalizeAppData(candidate);
  if (
    data.checklist.length +
      data.agenda.length +
      data.sessions.reduce((sum, s) => sum + s.messages.length, 0) +
      data.notes.length +
      (data.docNotes?.length ?? 0) ===
    0
  ) {
    throw new Error('That backup has no ATOM data in it.');
  }
  return data;
}

function stamp(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
}

/**
 * Writes a timestamped backup JSON file to `Directory.Cache` and opens the
 * native Android Share sheet so the user can save/share it without Scoped
 * Storage permission issues. Falls back to browser download on web.
 */
export async function exportBackupFile(data: AppData): Promise<'shared' | 'downloaded'> {
  const json = serializeBackup(data);
  const fileName = `atom-backup-${stamp()}.json`;

  if (!Capacitor.isNativePlatform()) {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    return 'downloaded';
  }

  const saved = await Filesystem.writeFile({
    path: fileName,
    data: json,
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
    recursive: true
  });

  await Share.share({
    title: 'ATOM Backup',
    text: `ATOM backup (${fileName})`,
    files: [saved.uri],
    dialogTitle: 'Share or save ATOM backup'
  });

  return 'shared';
}

const DAILY_BACKUP_KEY = 'atom:lastDailyBackupDate';
const DAILY_BACKUP_PATH = 'Atom/backup/atom-backup.json';

function todayKey(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function hasAnyData(data: AppData): boolean {
  return (
    data.checklist.length +
      data.agenda.length +
      data.sessions.reduce((sum, s) => sum + s.messages.length, 0) +
      data.notes.length +
      (data.docNotes?.length ?? 0) >
    0
  );
}

/**
 * Runs once per day in the morning (from 05:00 local time) when the app starts.
 * Writes (and overwrites) `Books/Atom/backup/atom-backup.json` in internal shared
 * storage so data can be recovered after an app data clear.
 */
export async function runDailyBackupIfDue(data: AppData): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  if (!hasAnyData(data)) return;

  const now = new Date();
  if (now.getHours() < 5) return;

  const today = todayKey();
  if (window.localStorage.getItem(DAILY_BACKUP_KEY) === today) return;

  try {
    await Filesystem.writeFile({
      path: DAILY_BACKUP_PATH,
      data: serializeBackup(data),
      directory: Directory.Documents,
      encoding: Encoding.UTF8,
      recursive: true
    });
    window.localStorage.setItem(DAILY_BACKUP_KEY, today);
  } catch {
    // Best-effort background backup; never block app startup.
  }
}

/** Opens the system file picker (used for restore). */
export function pickBackupFile(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.style.display = 'none';
    input.addEventListener('change', () => {
      resolve(input.files?.[0] ?? null);
      input.remove();
    });
    document.body.appendChild(input);
    input.click();
  });
}

export async function readBackupFile(file: File): Promise<AppData> {
  return parseBackup(await file.text());
}
