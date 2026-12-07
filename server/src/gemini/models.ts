// Single source of truth for the Gemini model and voice names. All are
// env-driven and read on each call, so overrides (GEMINI_LIVE_MODEL /
// GEMINI_TEXT_MODEL / GEMINI_LIVE_VOICE) are picked up without caching a
// stale value.

const DEFAULT_LIVE_MODEL = 'gemini-2.5-flash-native-audio-latest';
const DEFAULT_TEXT_MODEL = 'gemini-2.5-flash';

/** Model used for Gemini Live (voice) sessions. */
export function getLiveModel(): string {
  return process.env.GEMINI_LIVE_MODEL?.trim() || DEFAULT_LIVE_MODEL;
}

/** Model used for text turns and health probes. */
export function getTextModel(): string {
  return process.env.GEMINI_TEXT_MODEL?.trim() || DEFAULT_TEXT_MODEL;
}

/**
 * Prebuilt Gemini Live voice name (e.g. Puck, Charon, Kore, Fenrir, Aoede).
 * Returns undefined when unset so the API picks its default voice.
 */
export function getLiveVoice(): string | undefined {
  return process.env.GEMINI_LIVE_VOICE?.trim() || undefined;
}
