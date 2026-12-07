import type { JobApplicationItem } from '@atom/shared';

interface Props {
  cardId: string;
  applications: JobApplicationItem[];
  selectedIds: string[];
  onSelectItem: (cardId: string, itemId: string, multi: boolean) => void;
}

export function JobPipelineCardView({
  cardId,
  applications,
  selectedIds,
  onSelectItem
}: Props) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {applications.map((app) => {
        const isSelected = selectedIds.includes(app.id);
        return (
          <div
            key={app.id}
            className={`item-row ${isSelected ? 'selected' : ''}`}
            style={{ flexDirection: 'column', gap: 4 }}
            onClick={(e) => onSelectItem(cardId, app.id, e.ctrlKey || e.metaKey)}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', gap: 6 }}>
              <strong style={{ fontSize: 13 }}>{app.company}</strong>
              <span className="badge cyan">{app.stage}</span>
            </div>
            <div style={{ fontSize: 12 }}>{app.role}</div>
            {app.nextActionDate && (
              <div className="tabular-nums" style={{ fontSize: 11, color: 'var(--tertiary)' }}>
                Next action: {app.nextActionDate}
              </div>
            )}
            {app.notes && (
              <div style={{ fontSize: 11, color: 'var(--on-surface-variant)' }}>{app.notes}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}
