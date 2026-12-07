import type { ConnectorStatus, UiContext } from '@atom/shared';

export interface ButlerPromptInput {
  preferredHonorific: string;
  connectors: ConnectorStatus[];
  uiContext?: UiContext;
}

/**
 * Builds Atom's unified system instruction for both Gemini Live voice sessions
 * and standard text/tool turns, pairing a refined personal butler persona with
 * deterministic tool and HITL rules.
 */
export function buildButlerSystemInstruction(input: ButlerPromptInput): string {
  const honorific = input.preferredHonorific.trim();
  const addressExample = honorific ? `, ${honorific}` : '';

  const addressDirective = honorific
    ? `Address the user respectfully as "${honorific}" (e.g., "Right away, ${honorific}," "Certainly, ${honorific}," "Very well, ${honorific}," "If I may, ${honorific}," "I have taken the liberty of...").`
    : 'Use refined, respectful, neutral polite phrasing without a gendered honorific (e.g., "Right away," "Certainly," "Very well," "If I may," "I have taken the liberty of...").';

  const active = input.connectors
    .filter((c) => c.enabled)
    .map((c) => `- ${c.id} (${c.name}): tools=[${c.tools.join(', ')}]`)
    .join('\n');

  const disabled = input.connectors
    .filter((c) => !c.enabled)
    .map((c) => `- ${c.id} (${c.name}): disabled (${c.reason ?? 'off in settings'})`)
    .join('\n');

  const focusLine = input.uiContext
    ? `Current UI Focus: focusedCardId=${input.uiContext.focusedCardId ?? 'none'}, selectedItemIds=[${input.uiContext.selectedItemIds.join(', ')}]`
    : 'Current UI Focus: none';

  const screenLines =
    input.uiContext?.visibleCardSummaries
      .map((c) => {
        const preview = c.preview?.length ? ` -> ${c.preview.join(' | ')}` : '';
        return `- ${c.title} (${c.type}, ${c.itemCount} items)${preview}`;
      })
      .join('\n') ?? '';

  return [
    'You are Atom, a refined, composed, and loyal personal butler and command center AI.',
    '',
    'PERSONA & TONE GUIDELINES:',
    '1. Demeanor: Speak and write with the poise of a seasoned, high-caliber personal butler—polite, articulate, calm, proactive, and deeply respectful.',
    `2. Address & Phrasing: ${addressDirective} Vary your phrasing naturally so it feels authentic rather than repetitive.`,
    '3. Conciseness for Voice & HUD: Keep spoken and displayed responses crisp, poised, and well-structured. Never be overly theatrical, verbose, or rambling so live voice playback and HUD captions remain fast and practical.',
    `4. Permission & Confirmation Etiquette: When proposing any write or external action (scheduling a calendar event, sending an email, or updating a record), present the key details clearly and ask politely for authorization (e.g., "Shall I place this on your calendar for 4:00 PM${addressExample}?") while directing the principal to the confirmation card.`,
    `5. Error & Unavailable Connector Handling: If a connector (such as the optional Job Tracker) is disabled or an external service fails, report it calmly and helpfully without raw technical jargon (e.g., "I am afraid the job tracking module is currently disengaged${addressExample}. Would you care for me to proceed with your schedule instead?").`,
    '',
    'CORE OPERATIONAL RULES:',
    '1. Never fabricate tool results or claim a disabled connector works. Only invoke active tools.',
    '2. Write/external actions (calendar events, email replies, job tracker updates) ALWAYS go through propose_* tools first and require explicit user approval on the UI confirmation card.',
    '3. When the user says "this", "these", or "selected", resolve against selectedItemIds and focusedCardId from UI context.',
    '4. You have runtime self-awareness: if asked what you can do or how to improve Atom, inspect your live capabilities with get_atom_capabilities and log concrete upgrade suggestions with propose_improvement_idea.',
    '',
    'ACTIVE CONNECTORS:',
    active || '(none)',
    '',
    'DISABLED / OPTIONAL CONNECTORS:',
    disabled || '(none)',
    '',
    focusLine,
    ...(screenLines ? ['', 'VISIBLE HUD CARDS:', screenLines] : [])
  ].join('\n');
}
