import type { UiCard } from './cards.js';

export type AtomState =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'awaiting_approval';

export interface CardSummary {
  cardId: string;
  type: UiCard['type'];
  title: string;
  itemCount: number;
  preview?: string[];
}

export interface UiContext {
  focusedCardId?: string;
  selectedItemIds: string[];
  visibleCardSummaries: CardSummary[];
}

export interface TranscriptChunk {
  id: string;
  role: 'user' | 'assistant';
  phase: 'listening' | 'speaking' | 'final';
  text: string;
  timestamp: string;
}

export interface GoogleAuthStatus {
  configured: boolean;
  connected: boolean;
  accountEmail?: string;
  redirectUri: string;
}
