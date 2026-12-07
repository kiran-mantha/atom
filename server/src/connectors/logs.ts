import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { Type, type FunctionDeclaration } from '@google/genai';
import type { LogEntryItem, UiCard } from '@atom/shared';
import type {
  AtomConnector,
  ToolExecutionContext,
  ToolExecutionResult
} from './types.js';

function localTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export class LogsConnector implements AtomConnector {
  readonly id = 'logs' as const;
  readonly name = 'Daily Logs';
  readonly description =
    'Date-indexed 1-2 sentence daily journal/notes recorded via typing or voice.';
  readonly optional = false;

  constructor(private readonly db: DatabaseSync) {
    this.seedIfEmpty();
  }

  private seedIfEmpty(): void {
    const row = this.db
      .prepare('SELECT COUNT(*) as count FROM daily_logs')
      .get() as { count: number };
    if (row.count === 0) {
      const today = localTodayIsoDate();
      const now = new Date().toISOString();
      this.db
        .prepare(
          `INSERT INTO daily_logs (id, entry_date, content, source, created_at)
           VALUES (?, ?, ?, 'manual', ?)`
        )
        .run(
          'log-seed-1',
          today,
          'Initialized Atom command deck with Google OAuth, Stitch HUD, and daily logging.',
          now
        );
    }
  }

  isEnabled(): boolean {
    return true;
  }

  getDisabledReason(): string | undefined {
    return undefined;
  }

  getToolDeclarations(): FunctionDeclaration[] {
    return [
      {
        name: 'add_log_entry',
        description:
          'Record a concise 1-2 sentence daily log entry under today or a specific YYYY-MM-DD date.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            content: {
              type: Type.STRING,
              description: 'One or two sentences describing what happened or should be logged.'
            },
            date: {
              type: Type.STRING,
              description: 'Optional YYYY-MM-DD date (defaults to today).'
            }
          },
          required: ['content']
        }
      },
      {
        name: 'get_logs',
        description:
          'Read recorded daily log entries, optionally filtered by YYYY-MM-DD date or daysBack (e.g. 1 for yesterday, 30 for last month).',
        parameters: {
          type: Type.OBJECT,
          properties: {
            date: {
              type: Type.STRING,
              description: 'Optional exact YYYY-MM-DD date filter'
            },
            daysBack: {
              type: Type.INTEGER,
              description: 'Optional number of days back from today (e.g. 30 for one month)'
            },
            limit: {
              type: Type.INTEGER,
              description: 'Maximum entries to return (default 50)'
            }
          }
        }
      }
    ];
  }

  listEntries(date?: string, limit = 100, sinceDate?: string): LogEntryItem[] {
    if (date) {
      return this.db
        .prepare(
          `SELECT id, entry_date as entryDate, content, source, created_at as createdAt
           FROM daily_logs WHERE entry_date = ? ORDER BY created_at DESC LIMIT ?`
        )
        .all(date, limit) as unknown as LogEntryItem[];
    }
    if (sinceDate) {
      return this.db
        .prepare(
          `SELECT id, entry_date as entryDate, content, source, created_at as createdAt
           FROM daily_logs WHERE entry_date >= ? ORDER BY entry_date DESC, created_at DESC LIMIT ?`
        )
        .all(sinceDate, limit) as unknown as LogEntryItem[];
    }
    return this.db
      .prepare(
        `SELECT id, entry_date as entryDate, content, source, created_at as createdAt
         FROM daily_logs ORDER BY entry_date DESC, created_at DESC LIMIT ?`
      )
      .all(limit) as unknown as LogEntryItem[];
  }

  listAvailableDates(): string[] {
    const rows = this.db
      .prepare(`SELECT DISTINCT entry_date as entryDate FROM daily_logs ORDER BY entry_date DESC`)
      .all() as Array<{ entryDate: string }>;
    return rows.map((r) => r.entryDate);
  }

  addEntry(input: {
    content: string;
    date?: string;
    source?: LogEntryItem['source'];
  }): LogEntryItem {
    const id = `log-${crypto.randomBytes(4).toString('hex')}`;
    const entryDate = input.date?.trim() || localTodayIsoDate();
    const content = input.content.trim();
    const source = input.source ?? 'manual';
    const createdAt = new Date().toISOString();

    this.db
      .prepare(
        `INSERT INTO daily_logs (id, entry_date, content, source, created_at)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run(id, entryDate, content, source, createdAt);

    return { id, entryDate, content, source, createdAt };
  }

  deleteEntry(id: string): boolean {
    const info = this.db.prepare('DELETE FROM daily_logs WHERE id = ?').run(id);
    return info.changes > 0;
  }

  getDefaultCard(): UiCard {
    return {
      cardId: 'card-logs-daily',
      connectorId: 'logs',
      type: 'LogsCard',
      title: 'Logs',
      entries: this.listEntries(),
      availableDates: this.listAvailableDates()
    };
  }

  async executeTool(
    toolName: string,
    args: Record<string, unknown>,
    _ctx: ToolExecutionContext
  ): Promise<ToolExecutionResult> {
    if (toolName === 'add_log_entry') {
      const content = String(args.content ?? '').trim();
      if (!content) {
        return {
          status: 'ERROR',
          message: 'Log content cannot be empty.',
          recoverable: true
        };
      }
      const date = typeof args.date === 'string' && args.date.trim() ? args.date.trim() : undefined;
      const entry = this.addEntry({ content, date, source: 'voice' });
      return {
        status: 'OK',
        data: { recorded: entry },
        cards: [this.getDefaultCard()]
      };
    }

    if (toolName === 'get_logs') {
      const date = typeof args.date === 'string' && args.date.trim() ? args.date.trim() : undefined;
      const daysBack = typeof args.daysBack === 'number' && args.daysBack > 0 ? args.daysBack : undefined;
      const limit = typeof args.limit === 'number' ? args.limit : 50;
      let sinceDate: string | undefined;
      if (daysBack && !date) {
        const d = new Date();
        d.setDate(d.getDate() - daysBack);
        sinceDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      }
      const entries = this.listEntries(date, limit, sinceDate);
      return {
        status: 'OK',
        data: { entries, availableDates: this.listAvailableDates() },
        cards: [this.getDefaultCard()]
      };
    }

    return {
      status: 'ERROR',
      message: `Unknown logs tool: ${toolName}`,
      recoverable: true
    };
  }
}
