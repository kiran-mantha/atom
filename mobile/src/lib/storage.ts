import { Preferences } from '@capacitor/preferences';
import { createEmptyData, normalizeAppData } from './data';
import type { AppData } from './types';

const STORAGE_KEY = 'atom.data.v1';

/**
 * Data lives in Android SharedPreferences via Capacitor Preferences. That is
 * included in Android Auto Backup, so a reinstall on a device with backup
 * enabled can restore it. Manual export/import in the Data card is the
 * guaranteed way to move or keep data forever.
 */
export async function loadAppData(): Promise<AppData> {
  const { value } = await Preferences.get({ key: STORAGE_KEY });
  if (!value) return createEmptyData();
  try {
    return normalizeAppData(JSON.parse(value));
  } catch {
    return createEmptyData();
  }
}

export async function saveAppData(data: AppData): Promise<void> {
  await Preferences.set({ key: STORAGE_KEY, value: JSON.stringify(data) });
}

export async function clearStoredData(): Promise<void> {
  await Preferences.remove({ key: STORAGE_KEY });
}
