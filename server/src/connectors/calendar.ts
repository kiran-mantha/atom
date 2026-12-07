import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { Type, type FunctionDeclaration } from '@google/genai';
import type { CalendarEventItem, PendingProposal, UiCard } from '@atom/shared';
import type {
  AtomConnector,
  ToolExecutionContext,
  ToolExecutionResult
} from './types.js';
import type { GoogleOAuthManager } from '../auth/googleOAuth.js';

interface GoogleCalendarEventRaw {
  id: string;
  summary?: string;
  description?: string;
  location?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
  attendees?: Array<{ email?: string }>;
}

export class CalendarConnector implements AtomConnector {
  readonly id = 'calendar' as const;
  readonly name = 'Google Calendar';
  readonly description =
    'Read schedule, detect conflicts, and create Google Calendar events (or local sandbox when unlinked) gated by approval.';
  readonly optional = false;

  constructor(
    private readonly db: DatabaseSync,
    private readonly googleAuth?: GoogleOAuthManager
  ) {
    this.ensureTableAndSeed();
  }

  private ensureTableAndSeed(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS calendar_events (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        start_iso TEXT NOT NULL,
        end_iso TEXT NOT NULL,
        location TEXT,
        description TEXT,
        attendees_json TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL
      );
    `);

    const count = this.db
      .prepare('SELECT COUNT(*) as count FROM calendar_events')
      .get() as { count: number };

    if (count.count === 0) {
      const today = new Date();
      const isoAt = (dayOffset: number, hour: number, minute = 0): string => {
        const d = new Date(today);
        d.setDate(d.getDate() + dayOffset);
        d.setHours(hour, minute, 0, 0);
        return d.toISOString();
      };
      const now = new Date().toISOString();
      const stmt = this.db.prepare(`
        INSERT INTO calendar_events (id, title, start_iso, end_iso, location, description, attendees_json, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      stmt.run(
        'evt-1',
        'Deep Work: Atom Architecture',
        isoAt(0, 14, 0),
        isoAt(0, 15, 30),
        'Desk HUD',
        'Build Slice 1 voice + spatial card canvas.',
        '[]',
        now
      );
      stmt.run(
        'evt-2',
        'Evening Walk & Reset',
        isoAt(0, 18, 0),
        isoAt(0, 18, 45),
        'Outdoors',
        'Step away from screens.',
        '[]',
        now
      );
      stmt.run(
        'evt-3',
        'Weekly Planning Review',
        isoAt(1, 10, 0),
        isoAt(1, 10, 45),
        'Home Office',
        'Review checklist and improvement ideas.',
        '[]',
        now
      );
    }
  }

  isEnabled(): boolean {
    const row = this.db
      .prepare('SELECT enabled FROM connector_configs WHERE connector_id = ?')
      .get(this.id) as { enabled: number } | undefined;
    return Boolean(row?.enabled);
  }

  getDisabledReason(): string | undefined {
    return this.isEnabled() ? undefined : 'Disabled in Connector Settings';
  }

  getToolDeclarations(): FunctionDeclaration[] {
    return [
      {
        name: 'list_calendar_events',
        description: 'List calendar events in an optional ISO-8601 time window or matching a query.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            timeMin: { type: Type.STRING, description: 'ISO-8601 start filter' },
            timeMax: { type: Type.STRING, description: 'ISO-8601 end filter' },
            query: { type: Type.STRING }
          }
        }
      },
      {
        name: 'propose_calendar_event',
        description:
          'Propose creating a new calendar event. Returns PENDING_APPROVAL for explicit user confirmation.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            startIso: { type: Type.STRING, description: 'ISO-8601 start timestamp with timezone' },
            endIso: { type: Type.STRING, description: 'ISO-8601 end timestamp with timezone' },
            location: { type: Type.STRING },
            description: { type: Type.STRING },
            attendees: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ['title', 'startIso', 'endIso']
        }
      }
    ];
  }

  private async listGoogleEvents(filters?: {
    timeMin?: string;
    timeMax?: string;
    query?: string;
  }): Promise<CalendarEventItem[]> {
    if (!this.googleAuth) return [];
    const token = await this.googleAuth.getValidAccessToken();
    const now = new Date();
    const defaultMin = new Date(now.getTime() - 24 * 3600_000).toISOString();
    const defaultMax = new Date(now.getTime() + 14 * 24 * 3600_000).toISOString();

    const params = new URLSearchParams({
      singleEvents: 'true',
      orderBy: 'startTime',
      maxResults: '25',
      timeMin: filters?.timeMin || defaultMin,
      timeMax: filters?.timeMax || defaultMax
    });
    if (filters?.query) {
      params.set('q', filters.query);
    }

    const res = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params.toString()}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Google Calendar API error (${res.status}): ${errText}`);
    }

    const data = (await res.json()) as { items?: GoogleCalendarEventRaw[] };
    return (data.items ?? []).map((item) => ({
      id: item.id,
      title: item.summary || '(Untitled event)',
      startIso: item.start?.dateTime || item.start?.date || '',
      endIso: item.end?.dateTime || item.end?.date || '',
      location: item.location,
      description: item.description,
      attendees: item.attendees?.map((a) => a.email).filter((e): e is string => Boolean(e))
    }));
  }

  listSandboxEvents(filters?: {
    timeMin?: string;
    timeMax?: string;
    query?: string;
  }): CalendarEventItem[] {
    const rows = this.db
      .prepare(
        `SELECT id, title, start_iso as startIso, end_iso as endIso, location, description, attendees_json as attendeesJson
         FROM calendar_events
         ORDER BY start_iso ASC`
      )
      .all() as Array<{
      id: string;
      title: string;
      startIso: string;
      endIso: string;
      location: string | null;
      description: string | null;
      attendeesJson: string;
    }>;

    const minMs = filters?.timeMin ? Date.parse(filters.timeMin) : NaN;
    const maxMs = filters?.timeMax ? Date.parse(filters.timeMax) : NaN;
    const q = filters?.query?.trim().toLowerCase();

    return rows
      .filter((r) => {
        const startMs = Date.parse(r.startIso);
        const endMs = Date.parse(r.endIso);
        if (!Number.isNaN(minMs) && endMs < minMs) return false;
        if (!Number.isNaN(maxMs) && startMs > maxMs) return false;
        if (
          q &&
          !r.title.toLowerCase().includes(q) &&
          !(r.description ?? '').toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .map((r) => ({
        id: r.id,
        title: r.title,
        startIso: r.startIso,
        endIso: r.endIso,
        location: r.location ?? undefined,
        description: r.description ?? undefined,
        attendees: JSON.parse(r.attendeesJson) as string[]
      }));
  }

  // Synchronous helper kept for tests and sandbox inspection
  listEvents(filters?: {
    timeMin?: string;
    timeMax?: string;
    query?: string;
  }): CalendarEventItem[] {
    return this.listSandboxEvents(filters);
  }

  async fetchEvents(filters?: {
    timeMin?: string;
    timeMax?: string;
    query?: string;
  }): Promise<CalendarEventItem[]> {
    if (this.googleAuth?.isConnected()) {
      return this.listGoogleEvents(filters);
    }
    return this.listSandboxEvents(filters);
  }

  private async hasConflict(startIso: string, endIso: string): Promise<boolean> {
    const start = Date.parse(startIso);
    const end = Date.parse(endIso);
    const events = await this.fetchEvents({ timeMin: startIso, timeMax: endIso });
    return events.some((e) => {
      const eStart = Date.parse(e.startIso);
      const eEnd = Date.parse(e.endIso);
      return start < eEnd && end > eStart;
    });
  }

  async getDefaultCard(): Promise<UiCard> {
    const live = Boolean(this.googleAuth?.isConnected());
    const events = await this.fetchEvents();
    return {
      cardId: 'card-calendar-agenda',
      connectorId: 'calendar',
      type: 'CalendarCard',
      title: live ? 'Google Calendar' : 'Agenda (Sandbox)',
      events
    };
  }

  async executeTool(
    toolName: string,
    args: Record<string, unknown>,
    _ctx: ToolExecutionContext
  ): Promise<ToolExecutionResult> {
    if (toolName === 'list_calendar_events') {
      const events = await this.fetchEvents({
        timeMin: typeof args.timeMin === 'string' ? args.timeMin : undefined,
        timeMax: typeof args.timeMax === 'string' ? args.timeMax : undefined,
        query: typeof args.query === 'string' ? args.query : undefined
      });
      const live = Boolean(this.googleAuth?.isConnected());
      return {
        status: 'OK',
        data: { events, source: live ? 'google_calendar' : 'local_sandbox' },
        cards: [
          {
            cardId: 'card-calendar-agenda',
            connectorId: 'calendar',
            type: 'CalendarCard',
            title: live ? 'Google Calendar' : 'Agenda (Sandbox)',
            events
          }
        ]
      };
    }

    if (toolName === 'propose_calendar_event') {
      const title = String(args.title ?? '').trim();
      const startIso = String(args.startIso ?? '').trim();
      const endIso = String(args.endIso ?? '').trim();

      if (!title || Number.isNaN(Date.parse(startIso)) || Number.isNaN(Date.parse(endIso))) {
        return {
          status: 'ERROR',
          message: 'Valid title, startIso, and endIso (ISO-8601) are required.',
          recoverable: true
        };
      }

      const proposalId = `prop-${crypto.randomBytes(5).toString('hex')}`;
      const idempotencyKey = `cal-${crypto
        .createHash('sha256')
        .update(`${title}|${startIso}|${endIso}`)
        .digest('hex')
        .slice(0, 16)}-${Date.now()}`;
      const now = new Date().toISOString();
      const conflict = await this.hasConflict(startIso, endIso);

      const details = {
        title,
        startIso,
        endIso,
        location: typeof args.location === 'string' ? args.location : undefined,
        description: typeof args.description === 'string' ? args.description : undefined,
        attendees: Array.isArray(args.attendees) ? args.attendees : [],
        conflictDetected: conflict,
        target: this.googleAuth?.isConnected() ? 'google_calendar' : 'local_sandbox'
      };

      const summary = `${title} (${startIso} -> ${endIso})${conflict ? ' [OVERLAPS EXISTING EVENT]' : ''}`;

      this.db
        .prepare(
          `INSERT INTO proposals (proposal_id, idempotency_key, connector_id, tool_name, action_label, summary, payload_json, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING', ?)`
        )
        .run(
          proposalId,
          idempotencyKey,
          this.id,
          toolName,
          'Create Calendar Event',
          summary,
          JSON.stringify(details),
          now
        );

      const proposal: PendingProposal = {
        proposalId,
        idempotencyKey,
        connectorId: this.id,
        toolName,
        actionLabel: 'Create Calendar Event',
        summary,
        details,
        status: 'PENDING',
        createdAt: now
      };

      return {
        status: 'PENDING_APPROVAL',
        proposal
      };
    }

    return {
      status: 'ERROR',
      message: `Unknown calendar tool: ${toolName}`,
      recoverable: true
    };
  }

  async executeApprovedProposal(
    _toolName: string,
    payload: Record<string, unknown>
  ): Promise<ToolExecutionResult> {
    if (this.googleAuth?.isConnected()) {
      const token = await this.googleAuth.getValidAccessToken();
      const body = {
        summary: String(payload.title),
        start: { dateTime: String(payload.startIso) },
        end: { dateTime: String(payload.endIso) },
        location: typeof payload.location === 'string' ? payload.location : undefined,
        description: typeof payload.description === 'string' ? payload.description : undefined,
        attendees: Array.isArray(payload.attendees)
          ? payload.attendees.map((email) => ({ email: String(email) }))
          : undefined
      };

      const res = await fetch(
        'https://www.googleapis.com/calendar/v3/calendars/primary/events',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(body)
        }
      );

      if (!res.ok) {
        const errText = await res.text();
        return {
          status: 'ERROR',
          message: `Google Calendar insert failed (${res.status}): ${errText}`,
          recoverable: true
        };
      }

      const created = (await res.json()) as { id: string };
      return {
        status: 'OK',
        data: { createdEventId: created.id, source: 'google_calendar' },
        cards: [await this.getDefaultCard()]
      };
    }

    const id = `evt-${crypto.randomBytes(4).toString('hex')}`;
    const now = new Date().toISOString();

    this.db
      .prepare(
        `INSERT INTO calendar_events (id, title, start_iso, end_iso, location, description, attendees_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        String(payload.title),
        String(payload.startIso),
        String(payload.endIso),
        typeof payload.location === 'string' ? payload.location : null,
        typeof payload.description === 'string' ? payload.description : null,
        JSON.stringify(Array.isArray(payload.attendees) ? payload.attendees : []),
        now
      );

    return {
      status: 'OK',
      data: { createdEventId: id, source: 'local_sandbox' },
      cards: [await this.getDefaultCard()]
    };
  }
}
