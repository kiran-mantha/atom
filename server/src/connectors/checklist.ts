import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { Type, type FunctionDeclaration } from '@google/genai';
import type { ChecklistItem, UiCard } from '@atom/shared';
import type {
  AtomConnector,
  ToolExecutionContext,
  ToolExecutionResult
} from './types.js';

/** Default retention for completed checklist items, in hours. */
const DEFAULT_DONE_RETENTION_HOURS = 12;

/**
 * Retention window for completed checklist items, from
 * CHECKLIST_DONE_RETENTION_HOURS. Read on each call so a restart picks up
 * changes. Invalid or empty values fall back to the 12-hour default; 0 (or a
 * negative value) disables the purge entirely.
 */
function getDoneRetentionHours(): number {
  const raw = process.env.CHECKLIST_DONE_RETENTION_HOURS?.trim();
  if (raw === undefined || raw === '') return DEFAULT_DONE_RETENTION_HOURS;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return DEFAULT_DONE_RETENTION_HOURS;
  return parsed;
}

export class ChecklistConnector implements AtomConnector {
  readonly id = 'checklist' as const;
  readonly name = 'Daily Needs & Checklists';
  readonly description = 'Local SQLite task & routine tracker with tag filtering and direct selection.';
  readonly optional = false;

  constructor(private readonly db: DatabaseSync) {}

  isEnabled(): boolean {
    return true;
  }

  getDisabledReason(): string | undefined {
    return undefined;
  }

  getToolDeclarations(): FunctionDeclaration[] {
    return [
      {
        name: 'get_checklist',
        description: 'Fetch daily checklist items, optionally filtered by tag or completion status.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            tag: {
              type: Type.STRING,
              description: "Optional tag filter such as 'today', 'errands', or 'work'"
            },
            includeCompleted: {
              type: Type.BOOLEAN,
              description: 'Whether to include completed items (default true)'
            }
          }
        }
      },
      {
        name: 'add_checklist_item',
        description: 'Add a new item to the daily checklist.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            tag: { type: Type.STRING, description: "Defaults to 'today'" },
            priority: { type: Type.INTEGER, description: '0 (normal), 1 (high), 2 (urgent)' },
            dueDate: { type: Type.STRING, description: 'Optional ISO-8601 date YYYY-MM-DD' }
          },
          required: ['title']
        }
      },
      {
        name: 'toggle_checklist_item',
        description: 'Mark a checklist item as completed or incomplete. Use selectedItemIds from UI context when user says "this".',
        parameters: {
          type: Type.OBJECT,
          properties: {
            itemId: { type: Type.STRING },
            completed: { type: Type.BOOLEAN }
          },
          required: ['itemId', 'completed']
        }
      },
      {
        name: 'update_checklist_item',
        description: 'Update a checklist item title, tag, priority, or due date.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            itemId: { type: Type.STRING },
            title: { type: Type.STRING },
            tag: { type: Type.STRING },
            priority: { type: Type.INTEGER },
            dueDate: { type: Type.STRING }
          },
          required: ['itemId']
        }
      },
      {
        name: 'delete_checklist_item',
        description: 'Delete a checklist item by id.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            itemId: { type: Type.STRING }
          },
          required: ['itemId']
        }
      }
    ];
  }

  purgeCompletedOlderThan(hours: number = getDoneRetentionHours()): number {
    // Retention of 0 (or a negative value) disables the purge: completed
    // items are kept forever instead of being deleted on read.
    if (hours <= 0) return 0;
    const cutoffIso = new Date(Date.now() - hours * 3600_000).toISOString();
    const info = this.db
      .prepare(`DELETE FROM checklist_items WHERE completed = 1 AND updated_at <= ?`)
      .run(cutoffIso);
    return Number(info.changes ?? 0);
  }

  listItems(tag?: string, includeCompleted = true): ChecklistItem[] {
    this.purgeCompletedOlderThan();
    const clauses: string[] = [];
    const params: Array<string | number> = [];

    if (tag) {
      clauses.push('tag = ?');
      params.push(tag);
    }
    if (!includeCompleted) {
      clauses.push('completed = 0');
    }

    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = this.db
      .prepare(
        `SELECT id, title, tag, priority, completed, due_date as dueDate, position, updated_at as updatedAt
         FROM checklist_items
         ${where}
         ORDER BY completed ASC, priority DESC, position ASC, created_at ASC`
      )
      .all(...params) as Array<{
      id: string;
      title: string;
      tag: string;
      priority: number;
      completed: number;
      dueDate: string | null;
      position: number;
      updatedAt: string;
    }>;

    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      tag: r.tag,
      priority: r.priority,
      completed: Boolean(r.completed),
      dueDate: r.dueDate ?? undefined,
      position: r.position,
      updatedAt: r.updatedAt
    }));
  }

  addItem(input: {
    title: string;
    tag?: string;
    priority?: number;
    dueDate?: string;
  }): ChecklistItem {
    const id = `chk-${crypto.randomBytes(4).toString('hex')}`;
    const now = new Date().toISOString();
    const maxRow = this.db
      .prepare('SELECT COALESCE(MAX(position), -1) as maxPos FROM checklist_items')
      .get() as { maxPos: number };

    const tag = input.tag?.trim() || 'today';
    const priority = typeof input.priority === 'number' ? input.priority : 0;
    const position = maxRow.maxPos + 1;

    this.db
      .prepare(
        `INSERT INTO checklist_items (id, title, tag, priority, completed, due_date, position, created_at, updated_at)
         VALUES (?, ?, ?, ?, 0, ?, ?, ?, ?)`
      )
      .run(id, input.title.trim(), tag, priority, input.dueDate ?? null, position, now, now);

    return {
      id,
      title: input.title.trim(),
      tag,
      priority,
      completed: false,
      dueDate: input.dueDate,
      position,
      updatedAt: now
    };
  }

  toggleItem(itemId: string, completed: boolean): ChecklistItem | null {
    const now = new Date().toISOString();
    const info = this.db
      .prepare(`UPDATE checklist_items SET completed = ?, updated_at = ? WHERE id = ?`)
      .run(completed ? 1 : 0, now, itemId);
    if (info.changes === 0) return null;
    return this.listItems().find((i) => i.id === itemId) ?? null;
  }

  updateItem(
    itemId: string,
    patch: { title?: string; tag?: string; priority?: number; dueDate?: string }
  ): ChecklistItem | null {
    const existing = this.listItems().find((i) => i.id === itemId);
    if (!existing) return null;

    const now = new Date().toISOString();
    this.db
      .prepare(
        `UPDATE checklist_items
         SET title = ?, tag = ?, priority = ?, due_date = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        patch.title ?? existing.title,
        patch.tag ?? existing.tag,
        patch.priority ?? existing.priority,
        patch.dueDate !== undefined ? patch.dueDate : (existing.dueDate ?? null),
        now,
        itemId
      );

    return this.listItems().find((i) => i.id === itemId) ?? null;
  }

  deleteItem(itemId: string): boolean {
    const info = this.db
      .prepare(`DELETE FROM checklist_items WHERE id = ?`)
      .run(itemId);
    return info.changes > 0;
  }

  getDefaultCard(): UiCard {
    return {
      cardId: 'card-checklist-main',
      connectorId: 'checklist',
      type: 'ChecklistCard',
      title: 'Daily Checklist',
      items: this.listItems()
    };
  }

  async executeTool(
    toolName: string,
    args: Record<string, unknown>,
    ctx: ToolExecutionContext
  ): Promise<ToolExecutionResult> {
    const resolveTargetId = (): string | undefined => {
      if (typeof args.itemId === 'string' && args.itemId.trim()) {
        return args.itemId.trim();
      }
      return ctx.uiContext.selectedItemIds[0];
    };

    switch (toolName) {
      case 'get_checklist': {
        const tag = typeof args.tag === 'string' ? args.tag : undefined;
        const includeCompleted =
          typeof args.includeCompleted === 'boolean' ? args.includeCompleted : true;
        const items = this.listItems(tag, includeCompleted);
        return {
          status: 'OK',
          data: { items },
          cards: [this.getDefaultCard()]
        };
      }
      case 'add_checklist_item': {
        const title = String(args.title ?? '').trim();
        if (!title) {
          return { status: 'ERROR', message: 'Item title is required.', recoverable: true };
        }
        const item = this.addItem({
          title,
          tag: typeof args.tag === 'string' ? args.tag : undefined,
          priority: typeof args.priority === 'number' ? args.priority : undefined,
          dueDate: typeof args.dueDate === 'string' ? args.dueDate : undefined
        });
        return {
          status: 'OK',
          data: { added: item },
          cards: [this.getDefaultCard()]
        };
      }
      case 'toggle_checklist_item': {
        const itemId = resolveTargetId();
        if (!itemId) {
          return {
            status: 'ERROR',
            message: 'No checklist itemId provided or selected.',
            recoverable: true
          };
        }
        const completed = Boolean(args.completed);
        const updated = this.toggleItem(itemId, completed);
        if (!updated) {
          return {
            status: 'ERROR',
            message: `Checklist item "${itemId}" not found.`,
            recoverable: true
          };
        }
        return {
          status: 'OK',
          data: { updated },
          cards: [this.getDefaultCard()]
        };
      }
      case 'update_checklist_item': {
        const itemId = resolveTargetId();
        if (!itemId) {
          return {
            status: 'ERROR',
            message: 'No checklist itemId provided or selected.',
            recoverable: true
          };
        }
        const updated = this.updateItem(itemId, {
          title: typeof args.title === 'string' ? args.title : undefined,
          tag: typeof args.tag === 'string' ? args.tag : undefined,
          priority: typeof args.priority === 'number' ? args.priority : undefined,
          dueDate: typeof args.dueDate === 'string' ? args.dueDate : undefined
        });
        if (!updated) {
          return {
            status: 'ERROR',
            message: `Checklist item "${itemId}" not found.`,
            recoverable: true
          };
        }
        return {
          status: 'OK',
          data: { updated },
          cards: [this.getDefaultCard()]
        };
      }
      case 'delete_checklist_item': {
        const itemId = resolveTargetId();
        if (!itemId) {
          return {
            status: 'ERROR',
            message: 'No checklist itemId provided or selected.',
            recoverable: true
          };
        }
        const deleted = this.deleteItem(itemId);
        if (!deleted) {
          return {
            status: 'ERROR',
            message: `Checklist item "${itemId}" not found.`,
            recoverable: true
          };
        }
        return {
          status: 'OK',
          data: { deletedId: itemId },
          cards: [this.getDefaultCard()]
        };
      }
      default:
        return {
          status: 'ERROR',
          message: `Unknown checklist tool: ${toolName}`,
          recoverable: true
        };
    }
  }
}
