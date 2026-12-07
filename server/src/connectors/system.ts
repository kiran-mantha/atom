import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { Type, type FunctionDeclaration } from '@google/genai';
import type {
  ConnectorStatus,
  ImprovementIdeaItem,
  UiCard,
  UiContext
} from '@atom/shared';
import type {
  AtomConnector,
  ToolExecutionContext,
  ToolExecutionResult
} from './types.js';
import { AuditLogger } from '../utils/auditLog.js';
import { buildButlerSystemInstruction } from '../gemini/persona.js';

export class SystemConnector implements AtomConnector {
  readonly id = 'system' as const;
  readonly name = 'Atom Core & Self-Reflection';
  readonly description =
    'Runtime self-introspection of features, active connectors, audit health, and improvement backlog.';
  readonly optional = false;

  constructor(
    private readonly db: DatabaseSync,
    private readonly dbPath: string,
    private readonly audit: AuditLogger,
    private readonly getStatuses: () => ConnectorStatus[],
    private readonly getRuntimeMeta: () => { model: string; voiceActive: boolean }
  ) {}

  isEnabled(): boolean {
    return true;
  }

  getDisabledReason(): string | undefined {
    return undefined;
  }

  getToolDeclarations(): FunctionDeclaration[] {
    return [
      {
        name: 'get_atom_capabilities',
        description:
          'Inspect Atom’s live enabled/disabled connectors, active tools, recent errors, and system health. Use this when the user asks what Atom can do or how Atom can improve.',
        parameters: {
          type: Type.OBJECT,
          properties: {}
        }
      },
      {
        name: 'list_improvement_ideas',
        description: 'List Atom self-improvement ideas and feature proposals stored in SQLite.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            status: {
              type: Type.STRING,
              description: "Optional filter: 'proposed' | 'accepted' | 'dismissed' | 'implemented'"
            }
          }
        }
      },
      {
        name: 'propose_improvement_idea',
        description:
          'Log a concrete idea to improve Atom (new connector, UX workflow, automation, or reliability fix) onto the Improvement Roadmap card.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            category: {
              type: Type.STRING,
              description: "One of 'connector' | 'ux' | 'automation' | 'reliability'"
            },
            rationale: { type: Type.STRING }
          },
          required: ['title', 'category', 'rationale']
        }
      }
    ];
  }

  listIdeas(status?: string): ImprovementIdeaItem[] {
    const query = status
      ? `SELECT id, title, category, rationale, status, votes, created_at as createdAt
         FROM improvement_ideas WHERE status = ? ORDER BY votes DESC, created_at DESC`
      : `SELECT id, title, category, rationale, status, votes, created_at as createdAt
         FROM improvement_ideas ORDER BY votes DESC, created_at DESC`;

    const rows = (status
      ? this.db.prepare(query).all(status)
      : this.db.prepare(query).all()) as unknown as ImprovementIdeaItem[];
    return rows;
  }

  addIdea(input: {
    title: string;
    category: ImprovementIdeaItem['category'];
    rationale: string;
  }): ImprovementIdeaItem {
    const id = `idea-${crypto.randomBytes(4).toString('hex')}`;
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO improvement_ideas (id, title, category, rationale, status, votes, created_at)
         VALUES (?, ?, ?, ?, 'proposed', 1, ?)`
      )
      .run(id, input.title.trim(), input.category, input.rationale.trim(), now);

    return {
      id,
      title: input.title.trim(),
      category: input.category,
      rationale: input.rationale.trim(),
      status: 'proposed',
      votes: 1,
      createdAt: now
    };
  }

  updateIdeaStatus(
    id: string,
    status: ImprovementIdeaItem['status']
  ): ImprovementIdeaItem | null {
    const info = this.db
      .prepare(`UPDATE improvement_ideas SET status = ? WHERE id = ?`)
      .run(status, id);
    if (info.changes === 0) return null;
    return this.listIdeas().find((i) => i.id === id) ?? null;
  }

  voteIdea(id: string): ImprovementIdeaItem | null {
    const info = this.db
      .prepare(`UPDATE improvement_ideas SET votes = votes + 1 WHERE id = ?`)
      .run(id);
    if (info.changes === 0) return null;
    return this.listIdeas().find((i) => i.id === id) ?? null;
  }

  getCapabilitiesCard(): UiCard {
    const connectors = this.getStatuses();
    const recentErrors = this.audit.recentErrors(10);
    const meta = this.getRuntimeMeta();
    return {
      cardId: 'card-system-capabilities',
      connectorId: 'system',
      type: 'SystemCapabilitiesCard',
      title: 'Atom Core & Connectors',
      connectors,
      recentErrorsCount: recentErrors.length,
      runtimeInfo: {
        model: meta.model,
        voiceActive: meta.voiceActive,
        dbPath: this.dbPath
      }
    };
  }

  getIdeasCard(): UiCard {
    return {
      cardId: 'card-system-ideas',
      connectorId: 'system',
      type: 'ImprovementIdeasCard',
      title: 'Self-Improvement Roadmap',
      ideas: this.listIdeas()
    };
  }

  getDefaultCard(): UiCard {
    return this.getCapabilitiesCard();
  }

  getPreferredHonorific(): string {
    const row = this.db
      .prepare('SELECT config_json FROM connector_configs WHERE connector_id = ?')
      .get('system') as { config_json: string } | undefined;
    if (!row) return 'Sir';
    try {
      const parsed = JSON.parse(row.config_json) as { preferredHonorific?: string };
      return typeof parsed.preferredHonorific === 'string'
        ? parsed.preferredHonorific
        : 'Sir';
    } catch {
      return 'Sir';
    }
  }

  setPreferredHonorific(honorific: string): string {
    const clean = honorific.trim().slice(0, 32);
    const row = this.db
      .prepare('SELECT config_json FROM connector_configs WHERE connector_id = ?')
      .get('system') as { config_json: string } | undefined;
    let existing: Record<string, unknown> = {};
    if (row) {
      try {
        existing = JSON.parse(row.config_json) as Record<string, unknown>;
      } catch {
        existing = {};
      }
    }
    const nextConfig = JSON.stringify({ ...existing, preferredHonorific: clean });
    this.db
      .prepare(
        `UPDATE connector_configs SET config_json = ?, updated_at = ? WHERE connector_id = 'system'`
      )
      .run(nextConfig, new Date().toISOString());
    return clean;
  }

  buildSystemInstruction(uiContext?: UiContext): string {
    return buildButlerSystemInstruction({
      preferredHonorific: this.getPreferredHonorific(),
      connectors: this.getStatuses(),
      uiContext
    });
  }

  async executeTool(
    toolName: string,
    args: Record<string, unknown>,
    _ctx: ToolExecutionContext
  ): Promise<ToolExecutionResult> {
    switch (toolName) {
      case 'get_atom_capabilities': {
        const connectors = this.getStatuses();
        const recentErrors = this.audit.recentErrors(5);
        const ideas = this.listIdeas('proposed');
        return {
          status: 'OK',
          data: {
            connectors,
            recentErrors,
            proposedIdeasCount: ideas.length,
            architectureNotes: {
              storage: 'SQLite (WAL mode, local-first)',
              hitlGate: 'Proposals require explicit user confirmation before execution',
              gpuRole: 'UI acceleration + optional local VAD/Whisper/embeddings; Gemini runs in cloud'
            }
          },
          cards: [this.getCapabilitiesCard(), this.getIdeasCard()]
        };
      }
      case 'list_improvement_ideas': {
        const status = typeof args.status === 'string' ? args.status : undefined;
        return {
          status: 'OK',
          data: { ideas: this.listIdeas(status) },
          cards: [this.getIdeasCard()]
        };
      }
      case 'propose_improvement_idea': {
        const title = String(args.title ?? '').trim();
        const rationale = String(args.rationale ?? '').trim();
        const rawCat = String(args.category ?? 'automation');
        const category = (['connector', 'ux', 'automation', 'reliability'].includes(rawCat)
          ? rawCat
          : 'automation') as ImprovementIdeaItem['category'];

        if (!title || !rationale) {
          return {
            status: 'ERROR',
            message: 'Both title and rationale are required to propose an improvement idea.',
            recoverable: true
          };
        }

        const idea = this.addIdea({ title, category, rationale });
        return {
          status: 'OK',
          data: { idea },
          cards: [this.getIdeasCard()]
        };
      }
      default:
        return {
          status: 'ERROR',
          message: `Unknown system tool: ${toolName}`,
          recoverable: true
        };
    }
  }
}
