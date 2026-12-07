import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { Type, type FunctionDeclaration } from '@google/genai';
import type { JobApplicationItem, PendingProposal, UiCard } from '@atom/shared';
import type {
  AtomConnector,
  ToolExecutionContext,
  ToolExecutionResult
} from './types.js';

export class JobTrackerConnector implements AtomConnector {
  readonly id = 'job_tracker' as const;
  readonly name = 'Job Tracker (Optional Plugin)';
  readonly description =
    'Optional application pipeline tracker. When disabled, its tools and cards stay hidden.';
  readonly optional = true;

  constructor(private readonly db: DatabaseSync) {
    this.seedIfEmpty();
  }

  private seedIfEmpty(): void {
    const row = this.db
      .prepare('SELECT COUNT(*) as count FROM job_applications')
      .get() as { count: number };
    if (row.count === 0) {
      const now = new Date().toISOString();
      const stmt = this.db.prepare(`
        INSERT INTO job_applications (id, company, role, stage, next_action_date, notes, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      stmt.run(
        'job-1',
        'Vanguard Robotics',
        'Systems AI Engineer',
        'interview',
        new Date(Date.now() + 86400_000 * 2).toISOString().slice(0, 10),
        'Prepare system design walkthrough.',
        now
      );
      stmt.run(
        'job-2',
        'Helios Cloud',
        'Staff TypeScript Engineer',
        'applied',
        new Date(Date.now() + 86400_000 * 5).toISOString().slice(0, 10),
        'Follow up with recruiter if no response.',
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
    return this.isEnabled() ? undefined : 'Optional connector turned off in Settings';
  }

  getToolDeclarations(): FunctionDeclaration[] {
    return [
      {
        name: 'list_job_applications',
        description: 'List tracked job applications filtered by optional stage or company query.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            stage: {
              type: Type.STRING,
              description: 'applied | oa | interview | offer | rejected'
            },
            query: { type: Type.STRING }
          }
        }
      },
      {
        name: 'propose_job_application_update',
        description:
          'Propose updating a job application stage or follow-up date (requires HITL approval).',
        parameters: {
          type: Type.OBJECT,
          properties: {
            appIdOrCompany: { type: Type.STRING },
            stage: {
              type: Type.STRING,
              description: 'applied | oa | interview | offer | rejected'
            },
            nextActionDate: { type: Type.STRING },
            notes: { type: Type.STRING }
          },
          required: ['appIdOrCompany', 'stage']
        }
      }
    ];
  }

  listApplications(stage?: string, query?: string): JobApplicationItem[] {
    const rows = this.db
      .prepare(
        `SELECT id, company, role, stage, next_action_date as nextActionDate, notes
         FROM job_applications
         ORDER BY updated_at DESC`
      )
      .all() as Array<{
      id: string;
      company: string;
      role: string;
      stage: JobApplicationItem['stage'];
      nextActionDate: string | null;
      notes: string | null;
    }>;

    const q = query?.trim().toLowerCase();
    return rows
      .filter((r) => {
        if (stage && r.stage !== stage) return false;
        if (
          q &&
          !r.company.toLowerCase().includes(q) &&
          !r.role.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .map((r) => ({
        id: r.id,
        company: r.company,
        role: r.role,
        stage: r.stage,
        nextActionDate: r.nextActionDate ?? undefined,
        notes: r.notes ?? undefined
      }));
  }

  getDefaultCard(): UiCard {
    return {
      cardId: 'card-job-pipeline',
      connectorId: 'job_tracker',
      type: 'JobPipelineCard',
      title: 'Job Pipeline',
      applications: this.listApplications()
    };
  }

  async executeTool(
    toolName: string,
    args: Record<string, unknown>,
    ctx: ToolExecutionContext
  ): Promise<ToolExecutionResult> {
    if (toolName === 'list_job_applications') {
      const apps = this.listApplications(
        typeof args.stage === 'string' ? args.stage : undefined,
        typeof args.query === 'string' ? args.query : undefined
      );
      return {
        status: 'OK',
        data: { applications: apps },
        cards: [
          {
            cardId: 'card-job-pipeline',
            connectorId: 'job_tracker',
            type: 'JobPipelineCard',
            title: 'Job Pipeline',
            applications: apps
          }
        ]
      };
    }

    if (toolName === 'propose_job_application_update') {
      const target = String(
        args.appIdOrCompany ?? ctx.uiContext.selectedItemIds[0] ?? ''
      ).trim();
      const stage = String(args.stage ?? '').trim() as JobApplicationItem['stage'];
      if (!target || !stage) {
        return {
          status: 'ERROR',
          message: 'appIdOrCompany and stage are required.',
          recoverable: true
        };
      }

      const match = this.listApplications().find(
        (a) =>
          a.id === target || a.company.toLowerCase().includes(target.toLowerCase())
      );
      if (!match) {
        return {
          status: 'ERROR',
          message: `No job application found matching "${target}".`,
          recoverable: true
        };
      }

      const proposalId = `prop-${crypto.randomBytes(5).toString('hex')}`;
      const idempotencyKey = `job-${match.id}-${stage}-${Date.now()}`;
      const now = new Date().toISOString();
      const details = {
        appId: match.id,
        company: match.company,
        previousStage: match.stage,
        stage,
        nextActionDate:
          typeof args.nextActionDate === 'string'
            ? args.nextActionDate
            : match.nextActionDate,
        notes: typeof args.notes === 'string' ? args.notes : match.notes
      };
      const summary = `Move ${match.company} (${match.role}): ${match.stage} -> ${stage}`;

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
          'Update Job Application',
          summary,
          JSON.stringify(details),
          now
        );

      const proposal: PendingProposal = {
        proposalId,
        idempotencyKey,
        connectorId: this.id,
        toolName,
        actionLabel: 'Update Job Application',
        summary,
        details,
        status: 'PENDING',
        createdAt: now
      };
      return { status: 'PENDING_APPROVAL', proposal };
    }

    return {
      status: 'ERROR',
      message: `Unknown job_tracker tool: ${toolName}`,
      recoverable: true
    };
  }

  async executeApprovedProposal(
    _toolName: string,
    payload: Record<string, unknown>
  ): Promise<ToolExecutionResult> {
    this.db
      .prepare(
        `UPDATE job_applications
         SET stage = ?, next_action_date = ?, notes = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        String(payload.stage),
        typeof payload.nextActionDate === 'string' ? payload.nextActionDate : null,
        typeof payload.notes === 'string' ? payload.notes : null,
        new Date().toISOString(),
        String(payload.appId)
      );

    return {
      status: 'OK',
      data: { updatedAppId: payload.appId },
      cards: [this.getDefaultCard()]
    };
  }
}
