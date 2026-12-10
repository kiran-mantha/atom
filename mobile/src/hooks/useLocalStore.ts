import { useCallback, useEffect, useRef, useState } from 'react';
import { createEmptyData, purgeCompletedTasks } from '../lib/data';
import { clearStoredData, loadAppData, saveAppData } from '../lib/storage';
import type { AppData } from '../lib/types';

const SAVE_DEBOUNCE_MS = 400;

export interface LocalStore {
  data: AppData;
  ready: boolean;
  error: string | null;
  update: (recipe: (data: AppData) => AppData) => void;
  replace: (next: AppData) => void;
  getData: () => AppData;
  reset: () => Promise<void>;
  flush: () => Promise<void>;
}

/** Local-first store backed by Capacitor Preferences (Android SharedPreferences). */
export function useLocalStore(): LocalStore {
  const [data, setData] = useState<AppData>(() => createEmptyData());
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dataRef = useRef(data);
  const readyRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const persist = useCallback(async (next: AppData) => {
    if (!readyRef.current) return;
    try {
      await saveAppData(next);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? `Could not save data on this device: ${err.message}`
          : 'Could not save data on this device.'
      );
    }
  }, []);

  const flush = useCallback(async () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    await persist(dataRef.current);
  }, [persist]);

  const scheduleSave = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      void persist(dataRef.current);
    }, SAVE_DEBOUNCE_MS);
  }, [persist]);

  useEffect(() => {
    let active = true;
    loadAppData()
      .then((loaded) => {
        if (!active) return;
        const cleaned = purgeCompletedTasks(loaded);
        dataRef.current = cleaned;
        setData(cleaned);
        readyRef.current = true;
        setReady(true);
        if (cleaned !== loaded) {
          void persist(cleaned);
        }
      })
      .catch((err) => {
        if (!active) return;
        readyRef.current = true;
        setReady(true);
        setError(
          err instanceof Error
            ? `Could not read local data: ${err.message}`
            : 'Could not read local data.'
        );
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onHidden = () => {
      if (document.visibilityState === 'hidden') void flush();
    };
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      document.removeEventListener('visibilitychange', onHidden);
      void flush();
    };
  }, [flush]);

  const update = useCallback(
    (recipe: (current: AppData) => AppData) => {
      const next = recipe(dataRef.current);
      if (next === dataRef.current) return;
      dataRef.current = next;
      setData(next);
      scheduleSave();
    },
    [scheduleSave]
  );

  const replace = useCallback(
    (next: AppData) => {
      dataRef.current = next;
      setData(next);
      void persist(next);
    },
    [persist]
  );

  const getData = useCallback(() => dataRef.current, []);

  const reset = useCallback(async () => {
    await clearStoredData();
    const empty = createEmptyData();
    dataRef.current = empty;
    setData(empty);
    await persist(empty);
  }, [persist]);

  return { data, ready, error, update, replace, getData, reset, flush };
}
