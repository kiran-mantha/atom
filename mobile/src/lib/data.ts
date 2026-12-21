import { DEFAULT_THEME_ID, normalizeThemeId } from './themes';
import type {
  AgendaEvent,
  AppData,
  AssistantLanguage,
  ChatMessage,
  ChatSession,
  ChecklistItem,
  DocNote,
  ChecklistTag,
  Note,
  Settings
} from './types';

export const DEFAULT_TEXT_MODEL = 'gemini-3.5-flash-lite';
export const DEFAULT_LIVE_MODEL = 'gemini-3.8-live';
export const DEFAULT_VOICE = 'Puck';
export const DEFAULT_HONORIFIC = 'Sir';
export const DEFAULT_LANGUAGE: AssistantLanguage = 'English';
export const ASSISTANT_LANGUAGES: AssistantLanguage[] = ['English', 'Hindi', 'Telugu', 'Kannada'];
export const DEFAULT_REMINDER_MINUTES = 5;
export const REMINDER_MINUTE_OPTIONS = [0, 5, 10, 15, 30, 60] as const;
export const MAX_CHAT_MESSAGES = 200;
export const MAX_NOTES = 100;

const TAGS: ChecklistTag[] = ['today', 'work', 'errands'];

export function normalizeReminderMinutes(value: unknown): number {
  const num = Number(value);
  if (Number.isFinite(num) && (REMINDER_MINUTE_OPTIONS as readonly number[]).includes(num)) {
    return num;
  }
  return DEFAULT_REMINDER_MINUTES;
}

export function normalizeLanguage(value: unknown): AssistantLanguage {
  return typeof value === 'string' && ASSISTANT_LANGUAGES.includes(value as AssistantLanguage)
    ? (value as AssistantLanguage)
    : DEFAULT_LANGUAGE;
}

/** Key baked in at build time (`VITE_GEMINI_API_KEY`) for preconfigured builds. */
export function bakedApiKey(): string {
  return (import.meta.env.VITE_GEMINI_API_KEY as string | undefined)?.trim() ?? '';
}

export function defaultSettings(apiKey: string): Settings {
  return {
    apiKey,
    textModel: DEFAULT_TEXT_MODEL,
    liveModel: DEFAULT_LIVE_MODEL,
    voiceName: DEFAULT_VOICE,
    honorific: DEFAULT_HONORIFIC,
    fireflies: true,
    themeId: DEFAULT_THEME_ID,
    language: DEFAULT_LANGUAGE,
    reminderMinutes: DEFAULT_REMINDER_MINUTES,
    activeSessionId: null
  };
}

export function createEmptyData(apiKey = bakedApiKey()): AppData {
  return {
    version: 1,
    checklist: [],
    agenda: [],
    sessions: [],
    notes: [],
    docNotes: [],
    settings: { ...defaultSettings(apiKey), activeSessionId: null }
  };
}

export function makeId(prefix: string): string {
  const random =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${random}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function capMessages(messages: ChatMessage[]): ChatMessage[] {
  return messages.length > MAX_CHAT_MESSAGES ? messages.slice(messages.length - MAX_CHAT_MESSAGES) : messages;
}

/** Creates a new empty chat session and returns the new data with it set as active. */
export function createSession(data: AppData): AppData {
  const session: ChatSession = {
    id: makeId('chat'),
    title: 'New chat',
    messages: [],
    createdAt: nowIso(),
    updatedAt: nowIso()
  };
  return {
    ...data,
    sessions: [session, ...data.sessions],
    settings: { ...data.settings, activeSessionId: session.id }
  };
}

/** Deletes a session by id. If it was the active session, clears the active id. */
export function deleteSession(data: AppData, sessionId: string): AppData {
  return {
    ...data,
    sessions: data.sessions.filter((s) => s.id !== sessionId),
    settings: {
      ...data.settings,
      activeSessionId: data.settings.activeSessionId === sessionId ? null : data.settings.activeSessionId
    }
  };
}

/** Switches the active session. */
export function switchSession(data: AppData, sessionId: string | null): AppData {
  return { ...data, settings: { ...data.settings, activeSessionId: sessionId } };
}

/** Appends a message to the active session, updating its title from the first user message if needed. */
export function appendMessage(
  data: AppData,
  role: ChatMessage['role'],
  text: string
): AppData {
  const trimmed = text.trim();
  if (!trimmed) return data;
  const activeId = data.settings.activeSessionId;
  if (!activeId) return data;

  const message: ChatMessage = {
    id: makeId('msg'),
    role,
    text: trimmed,
    timestamp: nowIso()
  };

  const sessions = data.sessions.map((session) => {
    if (session.id !== activeId) return session;
    const nextMessages = capMessages([...session.messages, message]);
    let nextTitle = session.title;
    if (role === 'user' && session.messages.length === 0) {
      // Use first ~40 chars of the first user message as the session title
      nextTitle = trimmed.length > 40 ? trimmed.slice(0, 40).trim() + '…' : trimmed;
    }
    return {
      ...session,
      messages: nextMessages,
      title: nextTitle,
      updatedAt: nowIso()
    };
  });

  return { ...data, sessions };
}

/** Returns the messages of the active session, or an empty array if none. */
export function getActiveMessages(data: AppData): ChatMessage[] {
  const activeId = data.settings.activeSessionId;
  if (!activeId) return [];
  const session = data.sessions.find((s) => s.id === activeId);
  return session ? session.messages : [];
}

/** Clears all messages in the active session but keeps the session. */
export function clearActiveSession(data: AppData): AppData {
  const activeId = data.settings.activeSessionId;
  if (!activeId) return data;
  return {
    ...data,
    sessions: data.sessions.map((session) =>
      session.id === activeId ? { ...session, messages: [], updatedAt: nowIso(), title: 'New chat' } : session
    )
  };
}

export function clearChat(data: AppData): AppData {
  return clearActiveSession(data);
}

export function addChecklistItem(
  data: AppData,
  title: string,
  tag: ChecklistTag = 'today'
): AppData {
  const trimmed = title.trim();
  if (!trimmed) return data;
  const item: ChecklistItem = {
    id: makeId('task'),
    title: trimmed,
    tag: TAGS.includes(tag) ? tag : 'today',
    completed: false,
    createdAt: nowIso()
  };
  return { ...data, checklist: [item, ...data.checklist] };
}

export function toggleChecklistItem(
  data: AppData,
  id: string,
  completed: boolean
): AppData {
  return {
    ...data,
    checklist: data.checklist.map((item) =>
      item.id === id
        ? { ...item, completed, completedAt: completed ? nowIso() : undefined }
        : item
    )
  };
}

export function deleteChecklistItem(data: AppData, id: string): AppData {
  return { ...data, checklist: data.checklist.filter((item) => item.id !== id) };
}

/** Removes completed checklist items whose `completedAt` is older than `maxAgeMs` (default 12h). */
export function clearOldCompletedChecklist(
  data: AppData,
  maxAgeMs = 12 * 60 * 60 * 1000
): AppData {
  const cutoff = Date.now() - maxAgeMs;
  const filtered = data.checklist.filter((item) => {
    if (!item.completed) return true;
    const ts = item.completedAt ? new Date(item.completedAt).getTime() : NaN;
    return !Number.isFinite(ts) || ts > cutoff;
  });
  if (filtered.length === data.checklist.length) return data;
  return { ...data, checklist: filtered };
}

export function clearCompletedChecklist(data: AppData): AppData {
  return { ...data, checklist: data.checklist.filter((item) => !item.completed) };
}

export function addAgendaEvent(
  data: AppData,
  title: string,
  startIso: string,
  durationMinutes = 60,
  location?: string
): AppData {
  const trimmed = title.trim();
  const start = new Date(startIso);
  if (!trimmed || Number.isNaN(start.getTime())) return data;
  const event: AgendaEvent = {
    id: makeId('event'),
    title: trimmed,
    startIso: start.toISOString(),
    durationMinutes: Number.isFinite(durationMinutes)
      ? Math.min(24 * 60, Math.max(5, Math.round(durationMinutes)))
      : 60,
    location: location?.trim() || undefined,
    createdAt: nowIso()
  };
  return { ...data, agenda: [...data.agenda, event] };
}

export function deleteAgendaEvent(data: AppData, id: string): AppData {
  return { ...data, agenda: data.agenda.filter((event) => event.id !== id) };
}

/** Removes agenda events whose end time (start + duration) has already passed. */
export function clearFinishedAgenda(data: AppData): AppData {
  const now = Date.now();
  const filtered = data.agenda.filter((event) => {
    const startMs = new Date(event.startIso).getTime();
    if (!Number.isFinite(startMs)) return true;
    const endMs = startMs + event.durationMinutes * 60 * 1000;
    return endMs > now;
  });
  if (filtered.length === data.agenda.length) return data;
  return { ...data, agenda: filtered };
}

export const COMPLETED_TASK_RETENTION_MS = 12 * 60 * 60 * 1000;

/** Removes completed checklist items older than `retentionMs` (default 12 hours). */
export function purgeCompletedTasks(
  data: AppData,
  retentionMs: number = COMPLETED_TASK_RETENTION_MS,
  nowMs: number = Date.now()
): AppData {
  const nextChecklist = data.checklist.filter((item) => {
    if (!item.completed || !item.completedAt) return true;
    const completedMs = Date.parse(item.completedAt);
    if (Number.isNaN(completedMs)) return true;
    return nowMs - completedMs < retentionMs;
  });
  if (nextChecklist.length === data.checklist.length) return data;
  return { ...data, checklist: nextChecklist };
}

export function addDocNote(data: AppData, title: string, content: string): { data: AppData; note: DocNote } {
  const now = nowIso();
  const note: DocNote = {
    id: makeId('doc'),
    title,
    content,
    createdAt: now,
    updatedAt: now
  };
  return {
    data: { ...data, docNotes: [note, ...(data.docNotes ?? [])] },
    note
  };
}

export function updateDocNote(data: AppData, id: string, title: string, content: string): AppData {
  const now = nowIso();
  return {
    ...data,
    docNotes: (data.docNotes ?? []).map((n) =>
      n.id === id ? { ...n, title, content, updatedAt: now } : n
    )
  };
}

export function deleteDocNote(data: AppData, id: string): AppData {
  return {
    ...data,
    docNotes: (data.docNotes ?? []).filter((n) => n.id !== id)
  };
}

export function deleteNote(data: AppData, id: string): AppData {
  return {
    ...data,
    notes: data.notes.filter((note) => note.id !== id)
  };
}

export function rememberNote(data: AppData, text: string, dateYmd?: string): AppData {
  const trimmed = text.trim();
  if (!trimmed) return data;
  const createdAt =
    dateYmd && /^\d{4}-\d{2}-\d{2}$/.test(dateYmd)
      ? new Date(`${dateYmd}T12:00:00`).toISOString()
      : nowIso();
  const note: Note = { id: makeId('note'), text: trimmed, createdAt };
  const notes = [...data.notes, note];
  return { ...data, notes: notes.length > MAX_NOTES ? notes.slice(-MAX_NOTES) : notes };
}

export function updateSettings(data: AppData, patch: Partial<Settings>): AppData {
  return { ...data, settings: { ...data.settings, ...patch } };
}

/** Sorts agenda events upcoming-first, with past events after them. */
export function sortedAgenda(data: AppData, now = Date.now()): AgendaEvent[] {
  const upcoming: AgendaEvent[] = [];
  const past: AgendaEvent[] = [];
  for (const event of data.agenda) {
    (new Date(event.startIso).getTime() >= now ? upcoming : past).push(event);
  }
  const byStart = (a: AgendaEvent, b: AgendaEvent) =>
    new Date(a.startIso).getTime() - new Date(b.startIso).getTime();
  upcoming.sort(byStart);
  past.sort((a, b) => byStart(b, a));
  return [...upcoming, ...past];
}

function normalizeTag(tag: unknown): ChecklistTag {
  return typeof tag === 'string' && TAGS.includes(tag as ChecklistTag)
    ? (tag as ChecklistTag)
    : 'today';
}

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function isoOrNow(value: unknown): string {
  const date = new Date(str(value));
  return Number.isNaN(date.getTime()) ? nowIso() : date.toISOString();
}

/** Coerces untrusted data (storage / imported backup) into a valid AppData. */
export function normalizeAppData(raw: unknown): AppData {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Backup is not valid JSON data.');
  }
  const source = raw as Record<string, unknown>;
  const settingsSource = (source.settings ?? {}) as Record<string, unknown>;
  const textModel = str(settingsSource.textModel, DEFAULT_TEXT_MODEL).trim();
  const liveModel = str(settingsSource.liveModel, DEFAULT_LIVE_MODEL).trim();
  const voiceName = str(settingsSource.voiceName, DEFAULT_VOICE).trim();

  const checklist = Array.isArray(source.checklist)
    ? source.checklist
        .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
        .map((item) => ({
          id: str(item.id) || makeId('task'),
          title: str(item.title, str(item.text)).trim(),
          tag: normalizeTag(item.tag),
          completed: Boolean(item.completed),
          createdAt: isoOrNow(item.createdAt),
          completedAt: item.completedAt ? isoOrNow(item.completedAt) : undefined
        }))
        .filter((item) => item.title.length > 0)
    : [];

  const agenda = Array.isArray(source.agenda)
    ? source.agenda
        .filter((event): event is Record<string, unknown> => Boolean(event) && typeof event === 'object')
        .map((event) => ({
          id: str(event.id) || makeId('event'),
          title: str(event.title).trim(),
          startIso: isoOrNow(event.startIso ?? event.start),
          durationMinutes: Number.isFinite(Number(event.durationMinutes))
            ? Math.min(24 * 60, Math.max(5, Math.round(Number(event.durationMinutes))))
            : 60,
          location: str(event.location).trim() || undefined,
          notes: str(event.notes).trim() || undefined,
          createdAt: isoOrNow(event.createdAt)
        }))
        .filter((event) => event.title.length > 0)
    : [];

  // Migrate legacy flat `chat` array into a single session, or use existing `sessions`.
  let sessions: ChatSession[] = [];
  if (Array.isArray(source.sessions)) {
    sessions = source.sessions
      .filter((s): s is Record<string, unknown> => Boolean(s) && typeof s === 'object')
      .map((s) => {
        const messages = Array.isArray(s.messages)
          ? s.messages
              .filter((m): m is Record<string, unknown> => Boolean(m) && typeof m === 'object')
              .map((m) => ({
                id: str(m.id) || makeId('msg'),
                role: m.role === 'user' ? ('user' as const) : ('atom' as const),
                text: str(m.text).trim(),
                timestamp: isoOrNow(m.timestamp)
              }))
              .filter((m) => m.text.length > 0)
          : [];
        return {
          id: str(s.id) || makeId('chat'),
          title: str(s.title, 'New chat').trim() || 'New chat',
          messages,
          createdAt: isoOrNow(s.createdAt),
          updatedAt: isoOrNow(s.updatedAt)
        };
      })
      .filter((s) => s.messages.length > 0 || s.title !== 'New chat');
  }

  // Legacy fallback: if no sessions but there's a flat chat array, wrap it in one session.
  if (sessions.length === 0 && Array.isArray(source.chat)) {
    const legacyMessages = source.chat
      .filter((m): m is Record<string, unknown> => Boolean(m) && typeof m === 'object')
      .map((m) => ({
        id: str(m.id) || makeId('msg'),
        role: m.role === 'user' ? ('user' as const) : ('atom' as const),
        text: str(m.text).trim(),
        timestamp: isoOrNow(m.timestamp)
      }))
      .filter((m) => m.text.length > 0);
    if (legacyMessages.length > 0) {
      const firstUser = legacyMessages.find((m) => m.role === 'user');
      sessions.push({
        id: makeId('chat'),
        title: firstUser ? (firstUser.text.length > 40 ? firstUser.text.slice(0, 40).trim() + '…' : firstUser.text) : 'New chat',
        messages: legacyMessages,
        createdAt: legacyMessages[0]?.timestamp ?? nowIso(),
        updatedAt: legacyMessages[legacyMessages.length - 1]?.timestamp ?? nowIso()
      });
    }
  }

  const notes = Array.isArray(source.notes)
    ? source.notes
        .map((note) =>
          typeof note === 'string'
            ? { id: makeId('note'), text: note.trim(), createdAt: nowIso() }
            : {
                id: str((note as Record<string, unknown>)?.id) || makeId('note'),
                text: str((note as Record<string, unknown>)?.text).trim(),
                createdAt: isoOrNow((note as Record<string, unknown>)?.createdAt)
              }
        )
        .filter((note) => note.text.length > 0)
        .slice(-MAX_NOTES)
    : [];

  const docNotes: DocNote[] = Array.isArray(source.docNotes)
    ? source.docNotes
        .filter((n): n is Record<string, unknown> => Boolean(n) && typeof n === 'object')
        .map((n) => ({
          id: str(n.id) || makeId('doc'),
          title: str(n.title).trim(),
          content: str(n.content),
          createdAt: isoOrNow(n.createdAt),
          updatedAt: isoOrNow(n.updatedAt)
        }))
        .filter((n) => n.title.length > 0 || n.content.trim().length > 0)
    : [];

  return {
    version: 1,
    checklist,
    agenda,
    sessions,
    notes,
    docNotes,
    settings: {
      apiKey: str(settingsSource.apiKey).trim(),
      textModel: textModel || DEFAULT_TEXT_MODEL,
      liveModel: liveModel || DEFAULT_LIVE_MODEL,
      voiceName: voiceName || DEFAULT_VOICE,
      honorific: str(settingsSource.honorific, DEFAULT_HONORIFIC).trim() || DEFAULT_HONORIFIC,
      // Older backups have no flag: keep the effect on to match the original look.
      fireflies: settingsSource.fireflies === undefined ? true : Boolean(settingsSource.fireflies),
      themeId: normalizeThemeId(settingsSource.themeId),
      language: normalizeLanguage(settingsSource.language),
      reminderMinutes: normalizeReminderMinutes(settingsSource.reminderMinutes),
      lastBackupAt: str(settingsSource.lastBackupAt).trim() || undefined,
      activeSessionId: sessions.length > 0 ? sessions[0].id : null
    }
  };
}
