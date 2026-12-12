import { useCallback, useEffect, useRef, useState } from 'react';
import {
  checkForUpdate,
  describeUpdateError,
  downloadUrlFor,
  getLastCheckedAt,
  getSkippedVersion,
  isCheckDue,
  openExternal,
  setSkippedVersion
} from '../lib/updater';
import type { UpdateInfo } from '../lib/updater';
import { getInstalledVersion } from '../lib/version';
import type { InstalledVersion } from '../lib/version';

export type UpdateStatus = 'idle' | 'checking' | 'current' | 'available' | 'error';

export interface UpdaterController {
  installed: InstalledVersion | null;
  status: UpdateStatus;
  checking: boolean;
  update: UpdateInfo | null;
  latestVersion: string | null;
  message: string | null;
  lastCheckedAt: string | null;
  prompt: UpdateInfo | null;
  checkNow: () => Promise<void>;
  autoCheck: () => Promise<void>;
  skipPrompt: () => void;
  dismissPrompt: () => void;
  openDownload: (update?: UpdateInfo | null) => void;
}

/** Shared GitHub Releases update state, consumed by App and ConfigScreen. */
export function useUpdater(): UpdaterController {
  const [installed, setInstalled] = useState<InstalledVersion | null>(null);
  const [status, setStatus] = useState<UpdateStatus>('idle');
  const [update, setUpdate] = useState<UpdateInfo | null>(null);
  const [latestVersion, setLatestVersion] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(() => getLastCheckedAt());
  const [prompt, setPrompt] = useState<UpdateInfo | null>(null);

  const installedRef = useRef<InstalledVersion | null>(null);
  const busyRef = useRef(false);
  const autoRanRef = useRef(false);
  const dismissedRef = useRef('');

  useEffect(() => {
    let cancelled = false;
    getInstalledVersion()
      .then((value) => {
        if (cancelled) return;
        installedRef.current = value;
        setInstalled(value);
      })
      .catch(() => {
        if (cancelled) return;
        const fallback = { version: __APP_VERSION__, build: __APP_BUILD__ };
        installedRef.current = fallback;
        setInstalled(fallback);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const runCheck = useCallback(async (force: boolean, showPrompt: boolean) => {
    if (busyRef.current) return;
    if (!force && !isCheckDue()) return;

    busyRef.current = true;
    setStatus('checking');
    setMessage(null);
    try {
      let current = installedRef.current;
      if (!current) {
        current = await getInstalledVersion();
        installedRef.current = current;
        setInstalled(current);
      }

      const outcome = await checkForUpdate(current.version);
      setLatestVersion(outcome.latestVersion);
      setLastCheckedAt(outcome.checkedAt);

      if (outcome.update) {
        setUpdate(outcome.update);
        setStatus('available');
        setMessage(`Update available: v${outcome.update.version}.`);
        if (
          showPrompt &&
          outcome.update.version !== getSkippedVersion() &&
          outcome.update.version !== dismissedRef.current
        ) {
          setPrompt(outcome.update);
        }
      } else {
        setUpdate(null);
        setStatus('current');
        setMessage(`Up to date — latest is v${outcome.latestVersion ?? current.version}.`);
      }
    } catch (err) {
      setStatus('error');
      setMessage(describeUpdateError(err));
      setUpdate(null);
    } finally {
      busyRef.current = false;
    }
  }, []);

  // Manual check from Settings: always runs, never pops the modal.
  const checkNow = useCallback(() => runCheck(true, false), [runCheck]);

  // At most once per app session, and only when the interval has elapsed.
  const autoCheck = useCallback(async () => {
    if (autoRanRef.current) return;
    autoRanRef.current = true;
    await runCheck(false, true);
  }, [runCheck]);

  const skipPrompt = useCallback(() => {
    if (!prompt) return;
    setSkippedVersion(prompt.version);
    dismissedRef.current = prompt.version;
    setPrompt(null);
  }, [prompt]);

  const dismissPrompt = useCallback(() => {
    dismissedRef.current = prompt?.version ?? '';
    setPrompt(null);
  }, [prompt]);

  const openDownload = useCallback(
    (target?: UpdateInfo | null) => {
      const resolved = target ?? update;
      if (resolved) openExternal(downloadUrlFor(resolved));
    },
    [update]
  );

  return {
    installed,
    status,
    checking: status === 'checking',
    update,
    latestVersion,
    message,
    lastCheckedAt,
    prompt,
    checkNow,
    autoCheck,
    skipPrompt,
    dismissPrompt,
    openDownload
  };
}
