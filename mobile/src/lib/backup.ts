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
    data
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
  if (data.checklist.length + data.agenda.length + data.sessions.reduce((sum, s) => sum + s.messages.length, 0) + data.notes.length === 0) {
    throw new Error('That backup has no ATOM data in it.');
  }
  return data;
}

function stamp(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
}

/** Writes a backup JSON file and opens the Android share sheet. */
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

  // Write to Documents (persistent, discoverable via file manager) rather than
  // Cache, which the system can clear. This file is the user's portable copy —
  // it survives app deletion if copied off the device (via the share sheet,
  // USB, or a file manager), and Android Auto Backup restores the in-app store
  // on reinstall via res/xml/backup_rules.xml.
  const written = await Filesystem.writeFile({
    path: fileName,
    data: json,
    directory: Directory.Documents,
    encoding: Encoding.UTF8
  });
  await Share.share({
    title: 'ATOM backup',
    text: 'ATOM data backup',
    files: [written.uri],
    dialogTitle: 'Save or share your ATOM backup'
  });
  return 'shared';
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
