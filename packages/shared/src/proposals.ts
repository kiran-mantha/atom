import type { ConnectorId } from './cards.js';

export type ProposalStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'EXECUTED'
  | 'FAILED';

export interface PendingProposal {
  proposalId: string;
  idempotencyKey: string;
  connectorId: ConnectorId;
  toolName: string;
  actionLabel: string;
  summary: string;
  details: Record<string, unknown>;
  status: ProposalStatus;
  createdAt: string;
}
