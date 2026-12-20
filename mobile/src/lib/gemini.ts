import {
  GoogleGenAI,
  Modality,
  type FunctionResponse,
  type LiveServerMessage,
  type Part,
  type Session
} from '@google/genai';
import { TOOL_DECLARATIONS, runTool } from './tools';
import { getTheme } from './themes';
import type { AppData } from './types';

export type ToolRunner = (name: string, args: Record<string, unknown>) => Record<string, unknown>;

function localTime(): string {
  const now = new Date();
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return `${now.toLocaleString(undefined, {
    dateStyle: 'full',
    timeStyle: 'short'
  })} (${zone})`;
}

function promptData(data: AppData): string {
  const openTasks = data.checklist.filter((item) => !item.completed).slice(0, 12);
  const doneTasks = data.checklist.filter((item) => item.completed).length;
  const upcoming = data.agenda
    .filter((event) => new Date(event.startIso).getTime() >= Date.now())
    .sort((a, b) => new Date(a.startIso).getTime() - new Date(b.startIso).getTime())
    .slice(0, 8)
    .map(
      (event) =>
        `- ${event.title} at ${new Date(event.startIso).toLocaleString(undefined, {
          dateStyle: 'medium',
          timeStyle: 'short'
        })}${event.location ? ` (${event.location})` : ''}`
    );
  const notes = data.notes.slice(-8).map((note) => `- ${note.text}`);
  const docNotes = (data.docNotes ?? []).slice(0, 12).map((n) => `- ${n.title}`);
  const activeTheme = getTheme(data.settings.themeId);

  return [
    '',
    `Current date/time: ${localTime()}.`,
    `The user prefers to be addressed as "${data.settings.honorific}".`,
    `Preferred conversation language: ${data.settings.language}.`,
    `Active app theme: "${activeTheme.name}" (${activeTheme.id}, ${activeTheme.scheme} mode).`,
    '',
    'Local checklist (open items):',
    openTasks.length ? openTasks.map((item) => `- [${item.tag}] ${item.title}`).join('\n') : '- (empty)',
    `(${doneTasks} completed item${doneTasks === 1 ? '' : 's'}.)`,
    '',
    'Upcoming agenda:',
    upcoming.length ? upcoming.join('\n') : '- (empty)',
    '',
    'Notes page (saved documents):',
    docNotes.length ? docNotes.join('\n') : '- (none)',
    '',
    'Daily logs:',
    notes.length ? notes.join('\n') : '- (none)'
  ].join('\n');
}

export function buildSystemPrompt(data: AppData, mode: 'text' | 'voice'): string {
  const base = `You are ATOM, a personal AI assistant running entirely on the user's Android phone. There is no server: you are called directly from the app with the user's own Gemini API key.

Use the provided tools to read and change the local checklist, agenda, daily logs, Notes page documents, and app theme. Never claim to have added, completed, updated, deleted, scheduled, or switched anything unless a tool call succeeded. When calling add_checklist_item, always pass the exact category tag the user asked for: tag="work" for work/office items, tag="errands" for errands/chores/shopping items, and tag="today" for today items (only default to "today" when no category is mentioned). Never bulk-clear or delete all records, tasks, events, notes, or logs—even if asked; logs and history cannot be wiped, and only individual, explicitly named tasks, events, or Notes page documents may be deleted. Before deleting any single task, event, or note, always state the exact matched title back to the user and get explicit confirmation before calling delete with confirmed=true. When the user asks about Notes page documents (distinct from daily logs), use list_notes, create_note, update_note, and delete_note. When the user asks about themes or wants to change the app theme, use list_themes and switch_theme; before switching, always tell the user the exact matched theme name (and light/dark mode) and get explicit confirmation before calling switch_theme with confirmed=true. When the user gives a relative time ("tomorrow at 3pm"), resolve it against the current date/time listed below and pass a full ISO 8601 timestamp.

Be warm, concise, and practical. Do not invent data that is not in the local state below.`;

  const language = data.settings.language;
  const languageRule =
    language === 'English'
      ? '\nLanguage: Always converse and store all records in English.'
      : `\nLanguage: Always understand the user and reply (speak or write) strictly in ${language}. IMPORTANT STORAGE RULE: All saved records (checklist task titles, agenda event titles/locations, daily log entries, remembered facts, and Notes page titles/content) MUST always be translated into clear, natural English before calling any save/create/update tool. When reading back tasks, agenda events, logs, or notes that are stored in English, translate them into ${language} when presenting or speaking them to the user.`;

  const modeNote =
    mode === 'voice'
      ? '\nYou are speaking out loud. Use short, natural sentences, no markdown, no bullet lists, and keep answers under about 40 words unless asked for detail.'
      : '\nThe user is reading on a phone screen. Prefer 1-3 short paragraphs and plain text (no markdown tables).';

  return `${base}${languageRule}${modeNote}${promptData(data)}`;
}

function errorText(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;
  try {
    return JSON.stringify(err);
  } catch {
    return String(err);
  }
}

/** Maps SDK/HTTP errors to a short, actionable message for the UI. */
export function describeGeminiError(err: unknown): string {
  const raw = errorText(err);
  let detail = raw;
  try {
    const parsed = JSON.parse(raw) as { error?: { message?: string } };
    if (parsed?.error?.message) detail = parsed.error.message;
  } catch {
    // raw is already the message
  }

  if (/prepay|billing|credit|402/i.test(raw)) {
    return "Gemini rejected the request: this key's project has no remaining credits (HTTP 402). Add billing in Google AI Studio or use a different key.";
  }
  if (/api key not valid|API_KEY_INVALID|invalid api key/i.test(raw)) {
    return 'Google rejected the API key. Check it in Configuration.';
  }
  if (/429|resource has been exhausted|rate limit|quota/i.test(raw)) {
    return 'Gemini rate limit or quota reached. Wait a moment or check the plan for this key.';
  }
  if (/failed to fetch|networkerror|network error|load failed/i.test(raw)) {
    return "Couldn't reach Google's Gemini API. Check the phone's internet connection.";
  }
  if (/not found|404|is not supported/i.test(raw)) {
    return `The selected model was rejected: ${detail.slice(0, 220)}. Update the model in Configuration.`;
  }
  return detail.length > 320 ? `${detail.slice(0, 320)}…` : detail;
}

export interface TextTurnParams {
  apiKey: string;
  data: AppData;
  text: string;
  onTool: ToolRunner;
}

/** One text turn with tool support. Returns the assistant's reply. */
export async function runTextTurn({ apiKey, data, text, onTool }: TextTurnParams): Promise<string> {
  const ai = new GoogleGenAI({ apiKey });
  const activeSession = data.settings.activeSessionId
    ? data.sessions.find((s) => s.id === data.settings.activeSessionId)
    : undefined;
  const history = activeSession?.messages.slice(-24).map((message) => ({
    role: message.role === 'user' ? 'user' : 'model',
    parts: [{ text: message.text }]
  })) ?? [];
  const chat = ai.chats.create({
    model: data.settings.textModel,
    history,
    config: {
      systemInstruction: buildSystemPrompt(data, 'text'),
      tools: [{ functionDeclarations: TOOL_DECLARATIONS }]
    }
  });

  let message: Part[] | string = text;
  for (let round = 0; round < 4; round += 1) {
    const response = await chat.sendMessage({ message });
    const calls = response.functionCalls ?? [];
    if (calls.length === 0) {
      return (response.text ?? '').trim();
    }
    const responses: Part[] = calls.map((call) => ({
      functionResponse: {
        id: call.id,
        name: call.name,
        response: onTool(call.name ?? '', (call.args ?? {}) as Record<string, unknown>)
      }
    }));
    message = responses;
  }
  return 'I hit my tool limit for that request. Try asking in a simpler way.';
}

export interface LiveHandlers {
  onAudio: (pcmBase64: string) => void;
  onUserText: (text: string) => void;
  onModelText: (text: string) => void;
  onInterrupted: () => void;
  onTurnComplete: () => void;
  onError: (message: string) => void;
  onClose: () => void;
  onTool: ToolRunner;
}

/** Opens a Gemini Live session (direct WebSocket from the app). */
export async function connectLiveSession(
  apiKey: string,
  data: AppData,
  handlers: LiveHandlers
): Promise<Session> {
  const ai = new GoogleGenAI({ apiKey });

  let session: Session;
  const handleMessage = (message: LiveServerMessage) => {
    const content = message.serverContent;
    if (content?.interrupted) handlers.onInterrupted();

    for (const part of content?.modelTurn?.parts ?? []) {
      if (part.inlineData?.data) handlers.onAudio(part.inlineData.data);
      if (part.text) handlers.onModelText(part.text);
    }
    if (content?.inputTranscription?.text) handlers.onUserText(content.inputTranscription.text);
    if (content?.outputTranscription?.text) handlers.onModelText(content.outputTranscription.text);
    if (content?.turnComplete) handlers.onTurnComplete();

    const calls = message.toolCall?.functionCalls ?? [];
    if (calls.length > 0) {
      const functionResponses: FunctionResponse[] = calls.map((call) => ({
        id: call.id,
        name: call.name,
        response: handlers.onTool(call.name ?? '', (call.args ?? {}) as Record<string, unknown>)
      }));
      try {
        session.sendToolResponse({ functionResponses });
      } catch (err) {
        handlers.onError(describeGeminiError(err));
      }
    }
  };

  session = await ai.live.connect({
    model: data.settings.liveModel,
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: data.settings.voiceName }
        }
      },
      systemInstruction: { parts: [{ text: buildSystemPrompt(data, 'voice') }] },
      tools: [{ functionDeclarations: TOOL_DECLARATIONS }],
      inputAudioTranscription: {},
      outputAudioTranscription: {}
    },
    callbacks: {
      onmessage: handleMessage,
      onerror: (event) => handlers.onError(describeGeminiError(event)),
      onclose: () => handlers.onClose()
    }
  });

  return session;
}

/** Sends a tiny text request to validate a key/model. */
export async function testGeminiKey(
  apiKey: string,
  model: string
): Promise<{ ok: boolean; message: string }> {
  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model,
      contents: 'Reply with the single word: ready'
    });
    const reply = (response.text ?? '').trim();
    return { ok: true, message: `Connected to ${model}. Reply: "${reply.slice(0, 40) || 'ok'}"` };
  } catch (err) {
    return { ok: false, message: describeGeminiError(err) };
  }
}

export interface ModelOption {
  value: string;
  label: string;
}

/** Fetches available Gemini models for the given API key, split by chat vs live voice support. */
export async function fetchGeminiModels(
  apiKey: string
): Promise<{ chatModels: ModelOption[]; liveModels: ModelOption[] }> {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}&pageSize=100`
  );
  if (!res.ok) {
    throw new Error(`Failed to fetch models (${res.status})`);
  }
  const data = (await res.json()) as {
    models?: Array<{
      name?: string;
      displayName?: string;
      supportedGenerationMethods?: string[];
    }>;
  };
  const chatModels: ModelOption[] = [];
  const liveModels: ModelOption[] = [];

  const isPracticalGemini3Plus = (id: string) =>
    /^gemini-(3|4)/i.test(id) &&
    !/(embedding|imagen|veo|gemma|aqa|tts|image)/i.test(id);

  for (const m of data.models ?? []) {
    const rawName = m.name ?? '';
    const value = rawName.startsWith('models/') ? rawName.slice('models/'.length) : rawName;
    if (!value || !isPracticalGemini3Plus(value)) continue;
    const label = m.displayName ? `${m.displayName} (${value})` : value;
    const methods = m.supportedGenerationMethods ?? [];
    if (methods.includes('generateContent') && chatModels.length < 5) {
      chatModels.push({ value, label });
    }
    if (methods.includes('bidiGenerateContent') && liveModels.length < 5) {
      liveModels.push({ value, label });
    }
  }

  return { chatModels, liveModels };
}

export { runTool };
