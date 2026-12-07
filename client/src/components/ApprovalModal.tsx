import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import type { PendingProposal } from '@atom/shared';

interface Props {
  proposal: PendingProposal;
  onDecide: (proposalId: string, decision: 'APPROVE' | 'REJECT') => void;
}

export function ApprovalModal({ proposal, onDecide }: Props) {
  return (
    <div className="modal-backdrop">
      <div className="modal-panel">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <AlertTriangle size={20} color="var(--tertiary)" />
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, fontFamily: 'var(--font-display)' }}>
              Confirmation Required: {proposal.actionLabel}
            </div>
            <div
              style={{
                fontSize: 11,
                fontFamily: 'var(--font-mono)',
                color: 'var(--on-surface-variant)'
              }}
            >
              {proposal.connectorId} // {proposal.toolName} // {proposal.proposalId}
            </div>
          </div>
        </div>

        <div
          style={{
            padding: '10px 12px',
            borderRadius: 6,
            background: 'var(--surface-low)',
            border: '1px solid var(--outline-variant)',
            marginBottom: 12,
            fontSize: 13
          }}
        >
          {proposal.summary}
        </div>

        <pre
          style={{
            margin: '0 0 14px 0',
            padding: 10,
            borderRadius: 8,
            background: 'rgba(2, 6, 15, 0.9)',
            border: '1px solid rgba(148, 163, 184, 0.16)',
            fontFamily: 'var(--font-mono)',
            fontSize: 11,
            maxHeight: 200,
            overflow: 'auto',
            color: '#cbd5e1'
          }}
        >
          {JSON.stringify(proposal.details, null, 2)}
        </pre>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button
            type="button"
            className="hud-btn danger"
            onClick={() => onDecide(proposal.proposalId, 'REJECT')}
          >
            <XCircle size={14} /> Reject
          </button>
          <button
            type="button"
            className="hud-btn emerald"
            onClick={() => onDecide(proposal.proposalId, 'APPROVE')}
          >
            <CheckCircle2 size={14} /> Approve & Execute
          </button>
        </div>
      </div>
    </div>
  );
}
