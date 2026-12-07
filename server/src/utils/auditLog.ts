import type { DatabaseSync } from 'node:sqlite';
import type { ConnectorId } from '@atom/shared';

export class AuditLogger {
  constructor(private readonly db: DatabaseSync) {}

  log(entry: {
    correlationId: string;
    connectorId?: ConnectorId;
    action: string;
    status: 'OK' | 'PENDING' | 'ERROR' | 'DENIED';
    detail?: unknown;
  }): void {
    const stmt = this.db.prepare(`
      INSERT INTO audit_logs (correlation_id, connector_id, action, status, detail_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      entry.correlationId,
      entry.connectorId ?? null,
      entry.action,
      entry.status,
      entry.detail ? JSON.stringify(entry.detail) : null,
      new Date().toISOString()
    );
  }

  recentErrors(limit = 10): Array<{
    id: number;
    connectorId: string | null;
    action: string;
    detailJson: string | null;
    createdAt: string;
  }> {
    return this.db
      .prepare(
        `SELECT id, connector_id as connectorId, action, detail_json as detailJson, created_at as createdAt
         FROM audit_logs
         WHERE status = 'ERROR'
         ORDER BY id DESC
         LIMIT ?`
      )
      .all(limit) as Array<{
      id: number;
      connectorId: string | null;
      action: string;
      detailJson: string | null;
      createdAt: string;
    }>;
  }

  recentAll(limit = 25): Array<{
    id: number;
    correlationId: string;
    connectorId: string | null;
    action: string;
    status: string;
    detailJson: string | null;
    createdAt: string;
  }> {
    return this.db
      .prepare(
        `SELECT id, correlation_id as correlationId, connector_id as connectorId, action, status, detail_json as detailJson, created_at as createdAt
         FROM audit_logs
         ORDER BY id DESC
         LIMIT ?`
      )
      .all(limit) as Array<{
      id: number;
      correlationId: string;
      connectorId: string | null;
      action: string;
      status: string;
      detailJson: string | null;
      createdAt: string;
    }>;
  }
}
