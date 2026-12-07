import { Check, ThumbsUp, X } from 'lucide-react';
import type { ImprovementIdeaItem } from '@atom/shared';

interface Props {
  cardId: string;
  ideas: ImprovementIdeaItem[];
  selectedIds: string[];
  onSelectItem: (cardId: string, itemId: string, multi: boolean) => void;
}

export function ImprovementIdeasCardView({
  cardId,
  ideas,
  selectedIds,
  onSelectItem
}: Props) {
  const vote = async (id: string) => {
    await fetch(`/api/ideas/${id}/vote`, { method: 'POST' });
  };

  const setStatus = async (id: string, status: ImprovementIdeaItem['status']) => {
    await fetch(`/api/ideas/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ fontSize: 12, color: 'var(--on-surface-variant)' }}>
        Ask Atom: <em>"How can we improve Atom?"</em> to log new upgrades here.
      </div>
      {ideas.map((idea) => {
        const isSelected = selectedIds.includes(idea.id);
        return (
          <div
            key={idea.id}
            className={`item-row ${isSelected ? 'selected' : ''}`}
            style={{ flexDirection: 'column', gap: 6 }}
            onClick={(e) => onSelectItem(cardId, idea.id, e.ctrlKey || e.metaKey)}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', gap: 6 }}>
              <strong style={{ fontSize: 12 }}>{idea.title}</strong>
              <span
                className={`badge ${
                  idea.status === 'accepted' || idea.status === 'implemented'
                    ? 'emerald'
                    : idea.status === 'dismissed'
                      ? 'amber'
                      : 'cyan'
                }`}
              >
                {idea.status}
              </span>
            </div>
            <div style={{ fontSize: 12, color: 'var(--on-surface-variant)' }}>{idea.rationale}</div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                width: '100%'
              }}
            >
              <span className="badge">{idea.category}</span>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="hud-btn"
                  style={{ padding: '3px 7px', fontSize: 11 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    void vote(idea.id);
                  }}
                >
                  <ThumbsUp size={12} /> {idea.votes}
                </button>
                {idea.status === 'proposed' && (
                  <>
                    <button
                      type="button"
                      className="hud-btn emerald"
                      style={{ padding: '3px 7px', fontSize: 11 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        void setStatus(idea.id, 'accepted');
                      }}
                    >
                      <Check size={12} />
                    </button>
                    <button
                      type="button"
                      className="hud-btn danger"
                      style={{ padding: '3px 7px', fontSize: 11 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        void setStatus(idea.id, 'dismissed');
                      }}
                    >
                      <X size={12} />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
