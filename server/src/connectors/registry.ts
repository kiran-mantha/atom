import type { DatabaseSync } from 'node:sqlite';
import type { FunctionDeclaration } from '@google/genai';
import type {
  ConnectorId,
  ConnectorStatus,
  PendingProposal,
  UiCard
} from '@atom/shared';
import type {
  AtomConnector,
  ToolExecutionContext,
  ToolExecutionResult
} from './types.js';
import { AuditLogger } from '../utils/auditLog.js';

export class ConnectorRegistry {
  private readonly connectors = new Map<ConnectorId, AtomConnector>();
  private readonly toolOwners = new Map<string, ConnectorId>();

  constructor(
    private readonly db: DatabaseSync,
    private readonly audit: AuditLogger
  ) {}

  register(connector: AtomConnector): void {
    this.connectors.set(connector.id, connector);
    for (const decl of connector.getToolDeclarations()) {
      if (decl.name) {
        this.toolOwners.set(decl.name, connector.id);
      }
    }
  }

  getConnector(id: ConnectorId): AtomConnector | undefined {
    return this.connectors.get(id);
  }

  getStatuses(): ConnectorStatus[] {
    const statuses: ConnectorStatus[] = [];
    for (const conn of this.connectors.values()) {
      const enabled = conn.isEnabled();
      statuses.push({
        id: conn.id,
        name: conn.name,
        description: conn.description,
        optional: conn.optional,
        enabled,
        healthy: true,
        reason: enabled ? undefined : conn.getDisabledReason(),
        tools: enabled
          ? conn
              .getToolDeclarations()
              .map((t) => t.name)
              .filter((n): n is string => Boolean(n))
          : []
      });
    }
    return statuses;
  }

  getActiveToolDeclarations(): FunctionDeclaration[] {
    const decls: FunctionDeclaration[] = [];
    for (const conn of this.connectors.values()) {
      if (conn.isEnabled()) {
        decls.push(...conn.getToolDeclarations());
      }
    }
    return decls;
  }

  setConnectorEnabled(connectorId: ConnectorId, enabled: boolean): ConnectorStatus[] {
    if (connectorId === 'system' || connectorId === 'checklist' || connectorId === 'logs') {
      throw new Error(`Core connector "${connectorId}" cannot be disabled.`);
    }
    if (!this.connectors.has(connectorId)) {
      throw new Error(`Unknown connector "${connectorId}".`);
    }

    this.db
      .prepare(
        `UPDATE connector_configs SET enabled = ?, updated_at = ? WHERE connector_id = ?`
      )
      .run(enabled ? 1 : 0, new Date().toISOString(), connectorId);

    this.audit.log({
      correlationId: `toggle-${Date.now()}`,
      connectorId,
      action: enabled ? 'connector.enable' : 'connector.disable',
      status: 'OK'
    });

    return this.getStatuses();
  }

  async getInitialCards(): Promise<UiCard[]> {
    const cards: UiCard[] = [];
    for (const conn of this.connectors.values()) {
      if (conn.isEnabled()) {
        try {
          const card = await conn.getDefaultCard();
          if (card) cards.push(card);
        } catch (err) {
          this.audit.log({
            correlationId: `init-${Date.now()}`,
            connectorId: conn.id,
            action: 'connector.getDefaultCard',
            status: 'ERROR',
            detail: { message: err instanceof Error ? err.message : String(err) }
          });
        }
      }
    }
    return cards;
  }

  async dispatchTool(
    toolName: string,
    args: Record<string, unknown>,
    ctx: ToolExecutionContext
  ): Promise<ToolExecutionResult> {
    const ownerId = this.toolOwners.get(toolName);
    if (!ownerId) {
      this.audit.log({
        correlationId: ctx.correlationId,
        action: `tool.${toolName}`,
        status: 'ERROR',
        detail: { message: 'Unknown tool' }
      });
      return {
        status: 'ERROR',
        message: `Tool "${toolName}" is not registered.`,
        recoverable: true
      };
    }

    const conn = this.connectors.get(ownerId);
    if (!conn || !conn.isEnabled()) {
      this.audit.log({
        correlationId: ctx.correlationId,
        connectorId: ownerId,
        action: `tool.${toolName}`,
        status: 'DENIED',
        detail: { reason: 'Connector disabled' }
      });
      return {
        status: 'ERROR',
        message: `Connector "${ownerId}" is currently disabled.`,
        recoverable: true
      };
    }

    try {
      const result = await conn.executeTool(toolName, args, ctx);
      this.audit.log({
        correlationId: ctx.correlationId,
        connectorId: ownerId,
        action: `tool.${toolName}`,
        status:
          result.status === 'PENDING_APPROVAL'
            ? 'PENDING'
            : result.status === 'ERROR'
              ? 'ERROR'
              : 'OK',
        detail: result.status === 'ERROR' ? { message: result.message } : undefined
      });
      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.audit.log({
        correlationId: ctx.correlationId,
        connectorId: ownerId,
        action: `tool.${toolName}`,
        status: 'ERROR',
        detail: { message }
      });
      return {
        status: 'ERROR',
        message,
        recoverable: true
      };
    }
  }

  async resolveProposal(
    proposalId: string,
    decision: 'APPROVE' | 'REJECT',
    correlationId: string
  ): Promise<{
    proposal: PendingProposal;
    result?: ToolExecutionResult;
  }> {
    const row = this.db
      .prepare(`SELECT * FROM proposals WHERE proposal_id = ?`)
      .get(proposalId) as
      | {
          proposal_id: string;
          idempotency_key: string;
          connector_id: ConnectorId;
          tool_name: string;
          action_label: string;
          summary: string;
          payload_json: string;
          status: PendingProposal['status'];
          created_at: string;
        }
      | undefined;

    if (!row) {
      throw new Error(`Proposal "${proposalId}" not found.`);
    }

    const baseProposal: PendingProposal = {
      proposalId: row.proposal_id,
      idempotencyKey: row.idempotency_key,
      connectorId: row.connector_id,
      toolName: row.tool_name,
      actionLabel: row.action_label,
      summary: row.summary,
      details: JSON.parse(row.payload_json) as Record<string, unknown>,
      status: row.status,
      createdAt: row.created_at
    };

    if (row.status !== 'PENDING') {
      return { proposal: baseProposal };
    }

    const now = new Date().toISOString();
    if (decision === 'REJECT') {
      this.db
        .prepare(`UPDATE proposals SET status = 'REJECTED', resolved_at = ? WHERE proposal_id = ?`)
        .run(now, proposalId);
      this.audit.log({
        correlationId,
        connectorId: row.connector_id,
        action: `proposal.reject.${row.tool_name}`,
        status: 'DENIED',
        detail: { proposalId }
      });
      return { proposal: { ...baseProposal, status: 'REJECTED' } };
    }

    // APPROVE -> execute idempotently
    const conn = this.connectors.get(row.connector_id);
    if (!conn || !conn.isEnabled() || !conn.executeApprovedProposal) {
      this.db
        .prepare(`UPDATE proposals SET status = 'FAILED', resolved_at = ? WHERE proposal_id = ?`)
        .run(now, proposalId);
      throw new Error(`Connector "${row.connector_id}" cannot execute proposal.`);
    }

    const result = await conn.executeApprovedProposal(
      row.tool_name,
      baseProposal.details,
      {
        correlationId,
        uiContext: { selectedItemIds: [], visibleCardSummaries: [] }
      }
    );

    const nextStatus = result.status === 'OK' ? 'EXECUTED' : 'FAILED';
    this.db
      .prepare(`UPDATE proposals SET status = ?, resolved_at = ? WHERE proposal_id = ?`)
      .run(nextStatus, now, proposalId);

    this.audit.log({
      correlationId,
      connectorId: row.connector_id,
      action: `proposal.execute.${row.tool_name}`,
      status: nextStatus === 'EXECUTED' ? 'OK' : 'ERROR',
      detail: { proposalId }
    });

    return {
      proposal: { ...baseProposal, status: nextStatus },
      result
    };
  }
}
