import { useCallback, useEffect, useRef, useState } from 'react';
import type { Session } from '@google/genai';
import { useAudioPipeline } from './useAudioPipeline';
import { useLocalStore } from './useLocalStore';
import * as D from '../lib/data';
import { syncAgendaReminders } from '../lib/notifications';
import {
  connectLiveSession,
  describeGeminiError,
  runTextTurn,
  testGeminiKey
} from '../lib/gemini';
import { runTool } from '../lib/tools';
import { exportBackupFile, readBackupFile, runDailyBackupIfDue } from '../lib/backup';
import type { AtomStatus, ChecklistTag, Settings } from '../lib/types';

function mergeTranscription(previous: string, next: string): string {
  if (!previous) return next;
  if (!next) return previous;
  if (next.startsWith(previous)) return next;
  if (previous.endsWith(next)) return previous;
  return previous + next;
}

/** Local-only ATOM session: storage, Gemini text/voice, tools, backups. */
export function useAtomApp() {
  const store = useLocalStore();
  const [status, setStatus] = useState<AtomStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [liveUserText, setLiveUserText] = useState('');
  const [liveModelText, setLiveModelText] = useState('');

  const liveRef = useRef<Session | null>(null);
  const liveUserRef = useRef('');
  const liveModelRef = useRef('');
  const busyRef = useRef(false);

  const audio = useAudioPipeline((chunk) => {
    liveRef.current?.sendRealtimeInput({
      audio: { data: chunk, mimeType: 'audio/pcm;rate=16000' }
    });
  });

  const { flush, getData, replace, reset, update } = store;

  useEffect(() => {
    if (!store.ready) return;
    update((data) => D.clearFinishedAgenda(D.clearOldCompletedChecklist(data)));
    void runDailyBackupIfDue(getData());
  }, [store.ready, getData, update]);

  const executeTool = useCallback(
    (name: string, args: Record<string, unknown>) => {
      const current = getData();
      const result = runTool(name, args, current);
      if (result.data !== current) replace(result.data);
      return result.response;
    },
    [getData, replace]
  );

  const saveSettings = useCallback(
    (patch: Partial<Settings>) => {
      update((data) => {
        const normalized: Partial<Settings> = { ...patch };
        if (patch.apiKey !== undefined) normalized.apiKey = patch.apiKey.trim();
        if (patch.textModel !== undefined) {
          normalized.textModel = patch.textModel.trim() || D.DEFAULT_TEXT_MODEL;
        }
        if (patch.liveModel !== undefined) {
          normalized.liveModel = patch.liveModel.trim() || D.DEFAULT_LIVE_MODEL;
        }
        if (patch.voiceName !== undefined) {
          normalized.voiceName = patch.voiceName.trim() || D.DEFAULT_VOICE;
        }
        if (patch.honorific !== undefined) {
          normalized.honorific = patch.honorific.trim() || D.DEFAULT_HONORIFIC;
        }
        if (patch.themeId !== undefined) {
          normalized.themeId = patch.themeId;
        }
        if (patch.language !== undefined) {
          normalized.language = D.normalizeLanguage(patch.language);
        }
        if (patch.reminderMinutes !== undefined) {
          normalized.reminderMinutes = D.normalizeReminderMinutes(patch.reminderMinutes);
        }
        const next = D.updateSettings(data, normalized);
        if (patch.reminderMinutes !== undefined) {
          void syncAgendaReminders(next.agenda, next.settings.reminderMinutes);
        }
        return next;
      });
    },
    [update]
  );

  const addTask = useCallback(
    (title: string, tag: ChecklistTag = 'today') => {
      update((data) => D.addChecklistItem(data, title, tag));
    },
    [update]
  );

  const toggleTask = useCallback(
    (id: string, completed: boolean) => {
      update((data) => D.toggleChecklistItem(data, id, completed));
    },
    [update]
  );

  const deleteTask = useCallback(
    (id: string) => {
      update((data) => D.deleteChecklistItem(data, id));
    },
    [update]
  );

  const clearCompleted = useCallback(() => {
    update((data) => D.clearCompletedChecklist(data));
  }, [update]);

  const addEvent = useCallback(
    (title: string, startIso: string, durationMinutes = 60) => {
      update((data) => {
        const next = D.addAgendaEvent(data, title, startIso, durationMinutes);
        void syncAgendaReminders(next.agenda, next.settings.reminderMinutes);
        return next;
      });
    },
    [update]
  );

  const deleteEvent = useCallback(
    (id: string) => {
      update((data) => {
        const next = D.deleteAgendaEvent(data, id);
        void syncAgendaReminders(next.agenda, next.settings.reminderMinutes);
        return next;
      });
    },
    [update]
  );

  const newChat = useCallback(() => {
    let createdId = '';
    update((data) => {
      const next = D.createSession(data);
      createdId = next.settings.activeSessionId ?? '';
      return next;
    });
    return createdId;
  }, [update]);

  const deleteChat = useCallback(
    (sessionId: string) => {
      update((data) => D.deleteSession(data, sessionId));
    },
    [update]
  );

  const switchChat = useCallback(
    (sessionId: string | null) => {
      update((data) => D.switchSession(data, sessionId));
    },
    [update]
  );

  const clearChat = useCallback(() => {
    update((data) => D.clearActiveSession(data));
  }, [update]);

  const addLog = useCallback(
    (text: string, dateYmd?: string) => {
      update((data) => D.rememberNote(data, text, dateYmd));
    },
    [update]
  );

  const deleteLog = useCallback(
    (id: string) => {
      update((data) => D.deleteNote(data, id));
    },
    [update]
  );

  const addDocNote = useCallback(
    (title: string, content: string): string => {
      let createdId = '';
      update((data) => {
        const res = D.addDocNote(data, title, content);
        createdId = res.note.id;
        return res.data;
      });
      return createdId;
    },
    [update]
  );

  const updateDocNote = useCallback(
    (id: string, title: string, content: string) => {
      update((data) => D.updateDocNote(data, id, title, content));
    },
    [update]
  );

  const deleteDocNote = useCallback(
    (id: string) => {
      update((data) => D.deleteDocNote(data, id));
    },
    [update]
  );

  const sendTextTurn = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || busyRef.current) return;
      const data = getData();
      const apiKey = data.settings.apiKey.trim();
      if (!apiKey) {
        setError('Add your Gemini API key in Configuration first.');
        return;
      }
      busyRef.current = true;
      setBusy(true);
      setStatus('thinking');
      setError(null);
      update((current) => D.appendMessage(current, 'user', text));
      try {
        const reply = await runTextTurn({ apiKey, data, text, onTool: executeTool });
        update((current) => D.appendMessage(current, 'atom', reply || 'I have no response for that.'));
      } catch (err) {
        const message = describeGeminiError(err);
        setError(message);
        update((current) => D.appendMessage(current, 'atom', `⚠ ${message}`));
      } finally {
        busyRef.current = false;
        setBusy(false);
        setStatus('idle');
      }
    },
    [executeTool, getData, update]
  );

  const stopLiveVoice = useCallback(() => {
    const session = liveRef.current;
    liveRef.current = null;
    try {
      session?.close();
    } catch {
      // already closed
    }
    audio.stopMic();
    audio.interruptPlayback();
    liveUserRef.current = '';
    liveModelRef.current = '';
    setLiveUserText('');
    setLiveModelText('');
    setStatus('idle');
  }, [audio]);

  const startLiveVoice = useCallback(async () => {
    if (liveRef.current) {
      setStatus('listening');
      return;
    }
    const data = getData();
    const apiKey = data.settings.apiKey.trim();
    if (!apiKey) {
      setError('Add your Gemini API key in Configuration before starting voice mode.');
      return;
    }
    setError(null);

    // Ask for the microphone inside the user gesture, before the network call.
    const micOk = await audio.startMic();
    if (!micOk) return;

    try {
      const session = await connectLiveSession(apiKey, data, {
        onAudio: (base64) => {
          setStatus('speaking');
          audio.playPcmChunk(base64);
        },
        onUserText: (text) => {
          liveUserRef.current = mergeTranscription(liveUserRef.current, text);
          setLiveUserText(liveUserRef.current);
        },
        onModelText: (text) => {
          liveModelRef.current = mergeTranscription(liveModelRef.current, text);
          setLiveModelText(liveModelRef.current);
          setStatus('speaking');
        },
        onInterrupted: () => {
          audio.interruptPlayback();
          setStatus('listening');
        },
        onTurnComplete: () => {
          const user = liveUserRef.current.trim();
          const model = liveModelRef.current.trim();
          if (user || model) {
            update((current) => {
              let next = current;
              if (user) next = D.appendMessage(next, 'user', user);
              if (model) next = D.appendMessage(next, 'atom', model);
              return next;
            });
          }
          liveUserRef.current = '';
          liveModelRef.current = '';
          setLiveUserText('');
          setLiveModelText('');
          setStatus('listening');
        },
        onError: (message) => {
          setError(message);
          setStatus('idle');
        },
        onClose: () => {
          if (liveRef.current) {
            liveRef.current = null;
            setStatus('idle');
          }
        },
        onTool: executeTool
      });
      liveRef.current = session;
      setStatus('listening');
    } catch (err) {
      audio.stopMic();
      setError(describeGeminiError(err));
      setStatus('idle');
    }
  }, [audio, executeTool, getData, update]);

  const triggerBargeIn = useCallback(() => {
    audio.interruptPlayback();
    setStatus('listening');
  }, [audio]);

  const exportBackup = useCallback(async () => {
    try {
      const data = getData();
      const result = await exportBackupFile(data);
      update((current) =>
        D.updateSettings(current, { lastBackupAt: new Date().toISOString() })
      );
      await flush();
      return result;
    } catch (err) {
      const message =
        err instanceof Error ? `Could not export the backup: ${err.message}` : 'Could not export the backup.';
      setError(message);
      throw new Error(message);
    }
  }, [flush, getData, update]);

  const importBackup = useCallback(
    async (file: File) => {
      const next = await readBackupFile(file);
      const currentApiKey = getData().settings.apiKey;
      const merged = next.settings.apiKey
        ? next
        : D.updateSettings(next, { apiKey: currentApiKey });
      replace(merged);
      setError(null);
      return merged;
    },
    [getData, replace]
  );

  const eraseAll = useCallback(async () => {
    stopLiveVoice();
    const { apiKey, textModel, liveModel, voiceName, honorific, fireflies } = getData().settings;
    await reset();
    update((data) =>
      D.updateSettings(data, { apiKey, textModel, liveModel, voiceName, honorific, fireflies })
    );
    await flush();
    setError(null);
  }, [flush, getData, reset, stopLiveVoice, update]);

  const testKey = useCallback(
    (apiKey: string, model: string) => testGeminiKey(apiKey, model),
    []
  );

  return {
    store,
    audio,
    status,
    error,
    setError,
    busy,
    liveUserText,
    liveModelText,
    hasApiKey: store.data.settings.apiKey.trim().length > 0,
    saveSettings,
    addTask,
    toggleTask,
    deleteTask,
    clearCompleted,
    addEvent,
    deleteEvent,
    clearChat,
    newChat,
    deleteChat,
    switchChat,
    addLog,
    deleteLog,
    addDocNote,
    updateDocNote,
    deleteDocNote,
    sendTextTurn,
    startLiveVoice,
    stopLiveVoice,
    triggerBargeIn,
    exportBackup,
    importBackup,
    eraseAll,
    testKey
  };
}

export type AtomApp = ReturnType<typeof useAtomApp>;
