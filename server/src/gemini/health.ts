import { GoogleGenAI } from '@google/genai';
import type { GeminiLinkStatus } from '@atom/shared';
import { getTextModel } from './models.js';

export interface GeminiHealthState {
  status: GeminiLinkStatus;
  detail: string;
  checkedAt: string;
}

export class GeminiHealthTracker {
  private state: GeminiHealthState;

  constructor() {
    const hasKey = Boolean(process.env.GEMINI_API_KEY?.trim());
    this.state = {
      status: hasKey ? 'connected' : 'unconfigured',
      detail: hasKey
        ? 'GEMINI_API_KEY detected (not probed yet)'
        : 'GEMINI_API_KEY is missing from environment',
      checkedAt: new Date().toISOString()
    };
  }

  getState(): GeminiHealthState {
    return this.state;
  }

  markConnected(detail = 'Gemini API verified'): void {
    this.state = {
      status: 'connected',
      detail,
      checkedAt: new Date().toISOString()
    };
  }

  markError(detail: string): void {
    this.state = {
      status: 'error',
      detail,
      checkedAt: new Date().toISOString()
    };
  }

  async probe(): Promise<GeminiHealthState> {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      this.state = {
        status: 'unconfigured',
        detail: 'GEMINI_API_KEY is missing from environment',
        checkedAt: new Date().toISOString()
      };
      return this.state;
    }

    try {
      const ai = new GoogleGenAI({ apiKey });
      const model = getTextModel();
      await ai.models.get({ model });
      this.markConnected(`Verified ${model}`);
    } catch (err) {
      this.markError(err instanceof Error ? err.message : String(err));
    }
    return this.state;
  }
}
