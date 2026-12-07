import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { Type, type FunctionDeclaration } from '@google/genai';
import type { EmailSummaryItem, PendingProposal, UiCard } from '@atom/shared';
import type {
  AtomConnector,
  ToolExecutionContext,
  ToolExecutionResult
} from './types.js';
import type { GoogleOAuthManager } from '../auth/googleOAuth.js';

interface SandboxThread extends EmailSummaryItem {
  messages: Array<{ from: string; body: string; timestamp: string }>;
}

const SANDBOX_THREADS: SandboxThread[] = [
  {
    threadId: 'thr-101',
    sender: 'Dr. Priya Nair <clinic@cityhealth.example>',
    subject: 'Appointment confirmation: Thursday 4:30 PM',
    snippet: 'Please confirm if Thursday at 4:30 PM works for your follow-up consultation.',
    timestamp: new Date(Date.now() - 3600_000 * 3).toISOString(),
    hasAppointmentHint: true,
    extractedTime: 'Thursday 4:30 PM',
    messages: [
      {
        from: 'clinic@cityhealth.example',
        timestamp: new Date(Date.now() - 3600_000 * 3).toISOString(),
        body: 'Hi Kiran,\n\nWe have reserved Thursday at 4:30 PM for your follow-up consultation. Please reply to confirm or let us know if you need another slot.\n\nBest,\nCity Health Clinic'
      }
    ]
  },
  {
    threadId: 'thr-102',
    sender: 'Alex Chen <alex@studio.example>',
    subject: 'Design review sync next week?',
    snippet: 'Can we grab 30 mins Tuesday morning to review the Atom HUD layout?',
    timestamp: new Date(Date.now() - 3600_000 * 18).toISOString(),
    hasAppointmentHint: true,
    extractedTime: 'Tuesday morning',
    messages: [
      {
        from: 'alex@studio.example',
        timestamp: new Date(Date.now() - 3600_000 * 18).toISOString(),
        body: 'Hey! Can we grab 30 mins Tuesday morning to review the Atom HUD layout and card docking mechanics?'
      }
    ]
  },
  {
    threadId: 'thr-103',
    sender: 'Cloud Billing <no-reply@cloud.example>',
    subject: 'Monthly usage summary',
    snippet: 'Your current project usage is within free tier limits.',
    timestamp: new Date(Date.now() - 3600_000 * 36).toISOString(),
    hasAppointmentHint: false,
    messages: [
      {
        from: 'no-reply@cloud.example',
        timestamp: new Date(Date.now() - 3600_000 * 36).toISOString(),
        body: 'Your current monthly usage is $0.00 and remains within free tier limits.'
      }
    ]
  }
];

function decodeBase64Url(input?: string): string {
  if (!input) return '';
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(normalized, 'base64').toString('utf8');
}

function encodeBase64Url(input: string): string {
  return Buffer.from(input, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function extractBodyFromPayload(payload?: {
  mimeType?: string;
  body?: { data?: string };
  parts?: Array<{
    mimeType?: string;
    body?: { data?: string };
    parts?: unknown[];
  }>;
}): string {
  if (!payload) return '';
  if (payload.mimeType === 'text/plain' && payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }
  if (payload.parts) {
    for (const part of payload.parts) {
      const text = extractBodyFromPayload(part as typeof payload);
      if (text) return text;
    }
  }
  if (payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }
  return '';
}

function detectAppointmentHint(subject: string, snippet: string): {
  hasAppointmentHint: boolean;
  extractedTime?: string;
} {
  const combined = `${subject} ${snippet}`;
  const timeMatch = combined.match(
    /\b(\d{1,2}(:\d{2})?\s?(AM|PM|am|pm)|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|tomorrow)\b/
  );
  const keywordMatch = /\b(appointment|meeting|invite|interview|calendar|schedule|sync|call)\b/i.test(
    combined
  );
  return {
    hasAppointmentHint: Boolean(keywordMatch || timeMatch),
    extractedTime: timeMatch?.[0]
  };
}

export class GmailConnector implements AtomConnector {
  readonly id = 'gmail' as const;
  readonly name = 'Mail Feed';
  readonly description =
    'Latest 7 inbox threads, appointment detection, and HITL-gated email replies.';
  readonly optional = true;

  private static readonly MAX_DISPLAY_EMAILS = 7;

  constructor(
    private readonly db: DatabaseSync,
    private readonly googleAuth?: GoogleOAuthManager
  ) {}

  isEnabled(): boolean {
    const row = this.db
      .prepare('SELECT enabled FROM connector_configs WHERE connector_id = ?')
      .get(this.id) as { enabled: number } | undefined;
    return Boolean(row?.enabled);
  }

  getDisabledReason(): string | undefined {
    if (this.isEnabled()) return undefined;
    return this.googleAuth?.isConfigured()
      ? 'Click "Connect Google" in Connectors drawer or enable manually'
      : 'Disabled by default (connect Google OAuth or enable sandbox in Connectors)';
  }

  getToolDeclarations(): FunctionDeclaration[] {
    return [
      {
        name: 'search_emails',
        description:
          'Fetch or search inbox metadata (sender, subject, snippet, threadId). Defaults to Primary Inbox (excluding Promotions & Social). Set category to "promotions", "social", or "all" when the user asks to check those tabs. Omit query for the latest 7 emails.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            query: { type: Type.STRING },
            category: {
              type: Type.STRING,
              description: "Optional tab filter: 'primary' (default) | 'promotions' | 'social' | 'all'"
            },
            maxResults: { type: Type.INTEGER }
          }
        }
      },
      {
        name: 'read_email_thread',
        description: 'Read full messages for a specific email threadId (or selected UI email item).',
        parameters: {
          type: Type.OBJECT,
          properties: {
            threadId: { type: Type.STRING }
          },
          required: ['threadId']
        }
      },
      {
        name: 'extract_appointments',
        description: 'Surface emails that contain dates, times, or meeting invitations.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            windowDays: { type: Type.INTEGER }
          }
        }
      },
      {
        name: 'propose_email_reply',
        description: 'Draft an email reply for explicit HITL user approval before sending.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            threadId: { type: Type.STRING },
            to: { type: Type.STRING },
            subject: { type: Type.STRING },
            body: { type: Type.STRING }
          },
          required: ['threadId', 'to', 'subject', 'body']
        }
      }
    ];
  }

  private async searchGmailApi(
    query: string,
    maxResults = GmailConnector.MAX_DISPLAY_EMAILS,
    category: 'primary' | 'promotions' | 'social' | 'all' = 'primary'
  ): Promise<EmailSummaryItem[]> {
    if (!this.googleAuth) return [];
    const token = await this.googleAuth.getValidAccessToken();
    const capped = Math.min(GmailConnector.MAX_DISPLAY_EMAILS, Math.max(1, maxResults));

    const hasExplicitScope = /\b(category:|in:|label:)/i.test(query);
    const categoryPrefix = hasExplicitScope
      ? ''
      : category === 'promotions'
        ? 'in:inbox category:promotions'
        : category === 'social'
          ? 'in:inbox category:social'
          : category === 'all'
            ? 'in:inbox'
            : 'in:inbox -category:promotions -category:social';

    const effectiveQuery = [
      categoryPrefix,
      query.trim() ? (categoryPrefix ? `(${query.trim()})` : query.trim()) : ''
    ]
      .filter(Boolean)
      .join(' ');

    const listParams = new URLSearchParams({
      maxResults: String(capped * 2), // fetch slightly more message IDs in case multiple belong to same thread
      q: effectiveQuery
    });

    const listRes = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages?${listParams.toString()}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!listRes.ok) {
      const errText = await listRes.text();
      throw new Error(`Gmail search failed (${listRes.status}): ${errText}`);
    }
    const listData = (await listRes.json()) as {
      messages?: Array<{ id: string; threadId: string }>;
    };

    const items = listData.messages ?? [];
    const seenThreads = new Set<string>();
    const results: EmailSummaryItem[] = [];

    for (const msg of items) {
      if (results.length >= capped) break;
      if (seenThreads.has(msg.threadId)) continue;
      seenThreads.add(msg.threadId);

      const metaRes = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!metaRes.ok) continue;

      const meta = (await metaRes.json()) as {
        threadId: string;
        snippet?: string;
        internalDate?: string;
        payload?: { headers?: Array<{ name: string; value: string }> };
      };
      const headers = meta.payload?.headers ?? [];
      const getHeader = (name: string) =>
        headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value ?? '';

      const subject = getHeader('Subject') || '(No subject)';
      const sender = getHeader('From') || 'Unknown sender';
      const snippet = meta.snippet ?? '';
      const timestamp = meta.internalDate
        ? new Date(Number(meta.internalDate)).toISOString()
        : new Date().toISOString();
      const hint = detectAppointmentHint(subject, snippet);

      results.push({
        threadId: meta.threadId,
        sender,
        subject,
        snippet,
        timestamp,
        hasAppointmentHint: hint.hasAppointmentHint,
        extractedTime: hint.extractedTime
      });
    }

    return results;
  }

  private async readGmailThreadApi(threadId: string) {
    if (!this.googleAuth) throw new Error('Google auth unavailable');
    const token = await this.googleAuth.getValidAccessToken();
    const res = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/threads/${threadId}?format=full`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!res.ok) {
      throw new Error(`Gmail thread read failed (${res.status})`);
    }
    const thread = (await res.json()) as {
      id: string;
      messages?: Array<{
        id: string;
        internalDate?: string;
        snippet?: string;
        payload?: {
          headers?: Array<{ name: string; value: string }>;
          mimeType?: string;
          body?: { data?: string };
          parts?: unknown[];
        };
      }>;
    };

    const messages = (thread.messages ?? []).map((m) => {
      const headers = m.payload?.headers ?? [];
      const from =
        headers.find((h) => h.name.toLowerCase() === 'from')?.value ?? 'Unknown';
      const subject =
        headers.find((h) => h.name.toLowerCase() === 'subject')?.value ?? '';
      const body = extractBodyFromPayload(m.payload as never) || m.snippet || '';
      return {
        from,
        subject,
        timestamp: m.internalDate
          ? new Date(Number(m.internalDate)).toISOString()
          : new Date().toISOString(),
        body: body.slice(0, 4000)
      };
    });

    return { threadId: thread.id, messages };
  }

  async getDefaultCard(): Promise<UiCard> {
    if (this.googleAuth?.isConnected()) {
      const emails = await this.searchGmailApi('', GmailConnector.MAX_DISPLAY_EMAILS);
      return {
        cardId: 'card-gmail-inbox',
        connectorId: 'gmail',
        type: 'EmailListCard',
        title: 'Mail Feed',
        emails: emails.slice(0, GmailConnector.MAX_DISPLAY_EMAILS)
      };
    }

    return {
      cardId: 'card-gmail-inbox',
      connectorId: 'gmail',
      type: 'EmailListCard',
      title: 'Mail Feed (Sandbox)',
      emails: SANDBOX_THREADS.slice(0, GmailConnector.MAX_DISPLAY_EMAILS).map(
        ({ messages: _m, ...summary }) => summary
      )
    };
  }

  async executeTool(
    toolName: string,
    args: Record<string, unknown>,
    ctx: ToolExecutionContext
  ): Promise<ToolExecutionResult> {
    const live = Boolean(this.googleAuth?.isConnected());

    switch (toolName) {
      case 'search_emails': {
        const rawQ = String(args.query ?? '').trim();
        const normalizedQ = /^(sort:date|latest|recent|inbox|all|\*)$/i.test(rawQ)
          ? ''
          : rawQ;
        const q = normalizedQ;
        const rawCat = String(args.category ?? 'primary').toLowerCase();
        const category = (
          ['primary', 'promotions', 'social', 'all'].includes(rawCat) ? rawCat : 'primary'
        ) as 'primary' | 'promotions' | 'social' | 'all';
        const max =
          typeof args.maxResults === 'number'
            ? Math.min(GmailConnector.MAX_DISPLAY_EMAILS, args.maxResults)
            : GmailConnector.MAX_DISPLAY_EMAILS;

        if (live) {
          const emails = await this.searchGmailApi(q, max, category);
          const tabLabel = category === 'primary' ? '' : ` · ${category}`;
          return {
            status: 'OK',
            data: { emails, category, source: 'gmail' },
            cards: [
              {
                cardId: 'card-gmail-inbox',
                connectorId: 'gmail',
                type: 'EmailListCard',
                title: q ? `Mail Feed${tabLabel}: "${q}"` : `Mail Feed${tabLabel}`,
                emails: emails.slice(0, GmailConnector.MAX_DISPLAY_EMAILS)
              }
            ]
          };
        }

        const ql = q.toLowerCase();
        const matches = SANDBOX_THREADS.filter(
          (t) =>
            !ql ||
            t.subject.toLowerCase().includes(ql) ||
            t.sender.toLowerCase().includes(ql) ||
            t.snippet.toLowerCase().includes(ql)
        )
          .slice(0, max)
          .map(({ messages: _m, ...summary }) => summary);

        return {
          status: 'OK',
          data: { emails: matches, source: 'local_sandbox' },
          cards: [
            {
              cardId: 'card-gmail-inbox',
              connectorId: 'gmail',
              type: 'EmailListCard',
              title: q ? `Mail Feed: "${q}"` : 'Mail Feed (Sandbox)',
              emails: matches
            }
          ]
        };
      }
      case 'read_email_thread': {
        const threadId =
          typeof args.threadId === 'string' && args.threadId
            ? args.threadId
            : ctx.uiContext.selectedItemIds[0];
        if (!threadId) {
          return {
            status: 'ERROR',
            message: 'No threadId provided or selected.',
            recoverable: true
          };
        }

        if (live) {
          const thread = await this.readGmailThreadApi(threadId);
          return { status: 'OK', data: { thread, source: 'gmail' } };
        }

        const thread = SANDBOX_THREADS.find((t) => t.threadId === threadId);
        if (!thread) {
          return {
            status: 'ERROR',
            message: `Email thread "${threadId}" not found.`,
            recoverable: true
          };
        }
        return { status: 'OK', data: { thread, source: 'local_sandbox' } };
      }
      case 'extract_appointments': {
        const days = typeof args.windowDays === 'number' ? args.windowDays : 14;
        if (live) {
          const emails = await this.searchGmailApi(
            `(appointment OR meeting OR invite OR schedule OR interview) newer_than:${days}d`,
            GmailConnector.MAX_DISPLAY_EMAILS
          );
          return {
            status: 'OK',
            data: { appointments: emails, source: 'gmail' },
            cards: [
              {
                cardId: 'card-gmail-inbox',
                connectorId: 'gmail',
                type: 'EmailListCard',
                title: 'Mail Feed · Appointments',
                emails
              }
            ]
          };
        }

        const appts = SANDBOX_THREADS.filter((t) => t.hasAppointmentHint)
          .slice(0, GmailConnector.MAX_DISPLAY_EMAILS)
          .map(({ messages: _m, ...summary }) => summary);
        return {
          status: 'OK',
          data: { appointments: appts, source: 'local_sandbox' },
          cards: [
            {
              cardId: 'card-gmail-inbox',
              connectorId: 'gmail',
              type: 'EmailListCard',
              title: 'Mail Feed · Appointments',
              emails: appts
            }
          ]
        };
      }
      case 'propose_email_reply': {
        const threadId = String(args.threadId ?? ctx.uiContext.selectedItemIds[0] ?? '').trim();
        const to = String(args.to ?? '').trim();
        const subject = String(args.subject ?? '').trim();
        const body = String(args.body ?? '').trim();
        if (!to || !subject || !body) {
          return {
            status: 'ERROR',
            message: 'to, subject, and body are required to propose an email reply.',
            recoverable: true
          };
        }

        const proposalId = `prop-${crypto.randomBytes(5).toString('hex')}`;
        const idempotencyKey = `mail-${crypto
          .createHash('sha256')
          .update(`${threadId}|${to}|${subject}|${body}`)
          .digest('hex')
          .slice(0, 16)}-${Date.now()}`;
        const now = new Date().toISOString();
        const details = {
          threadId,
          to,
          subject,
          body,
          target: live ? 'gmail' : 'local_sandbox'
        };
        const summary = `Reply to ${to} — "${subject}"`;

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
            'Send Email Reply',
            summary,
            JSON.stringify(details),
            now
          );

        const proposal: PendingProposal = {
          proposalId,
          idempotencyKey,
          connectorId: this.id,
          toolName,
          actionLabel: 'Send Email Reply',
          summary,
          details,
          status: 'PENDING',
          createdAt: now
        };
        return { status: 'PENDING_APPROVAL', proposal };
      }
      default:
        return {
          status: 'ERROR',
          message: `Unknown gmail tool: ${toolName}`,
          recoverable: true
        };
    }
  }

  async executeApprovedProposal(
    _toolName: string,
    payload: Record<string, unknown>
  ): Promise<ToolExecutionResult> {
    if (this.googleAuth?.isConnected()) {
      const token = await this.googleAuth.getValidAccessToken();
      const to = String(payload.to ?? '');
      const subject = String(payload.subject ?? '');
      const bodyText = String(payload.body ?? '');
      const threadId = typeof payload.threadId === 'string' ? payload.threadId : undefined;

      const rawMime = [
        `To: ${to}`,
        `Subject: ${subject}`,
        'Content-Type: text/plain; charset="UTF-8"',
        '',
        bodyText
      ].join('\r\n');

      const res = await fetch(
        'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            raw: encodeBase64Url(rawMime),
            threadId: threadId || undefined
          })
        }
      );

      if (!res.ok) {
        const errText = await res.text();
        return {
          status: 'ERROR',
          message: `Gmail send failed (${res.status}): ${errText}`,
          recoverable: true
        };
      }

      return {
        status: 'OK',
        data: { sent: true, to, subject, source: 'gmail' },
        cards: [await this.getDefaultCard()]
      };
    }

    const thread = SANDBOX_THREADS.find((t) => t.threadId === payload.threadId);
    if (thread) {
      thread.messages.push({
        from: 'me (Atom)',
        timestamp: new Date().toISOString(),
        body: String(payload.body ?? '')
      });
    }
    return {
      status: 'OK',
      data: { sent: true, to: payload.to, subject: payload.subject, source: 'local_sandbox' },
      cards: [await this.getDefaultCard()]
    };
  }
}
