import type { ThemeId } from './themes';

export type ChecklistTag = 'today' | 'work' | 'errands';

export type AssistantLanguage = 'English' | 'Hindi' | 'Telugu' | 'Kannada';

export interface ChecklistItem {
  id: string;
  title: string;
  tag: ChecklistTag;
  completed: boolean;
  createdAt: string;
  completedAt?: string;
}

export interface AgendaEvent {
  id: string;
  title: string;
  startIso: string;
  durationMinutes: number;
  location?: string;
  notes?: string;
  createdAt: string;
}

export type ChatRole = 'user' | 'atom';

export interface ChatMessage {
  id: string;
  role: ChatRole;
  text: string;
  timestamp: string;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface Note {
  id: string;
  text: string;
  createdAt: string;
}

export interface Settings {
  /** Gemini API key. Stored only on this device. */
  apiKey: string;
  textModel: string;
  liveModel: string;
  voiceName: string;
  honorific: string;
  lastBackupAt?: string;
  activeSessionId: string | null;
  /** Ambient firefly animation on the backdrop. Off saves a lot of battery. */
  fireflies: boolean;
  /** Active visual theme (Orbital default or Stitch Themes 01-15). */
  themeId: ThemeId;
  /** Preferred language for communicating with the assistant (records stay in English). */
  language: AssistantLanguage;
  /** Minutes before an agenda event start to fire the local reminder notification. */
  reminderMinutes: number;
}

export interface DocNote {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppData {
  version: 1;
  checklist: ChecklistItem[];
  agenda: AgendaEvent[];
  sessions: ChatSession[];
  notes: Note[];
  docNotes?: DocNote[];
  settings: Settings;
}

export interface BackupFile {
  app: 'atom-mobile';
  version: 1;
  exportedAt: string;
  data: AppData;
}

export type AtomStatus = 'idle' | 'listening' | 'thinking' | 'speaking';
