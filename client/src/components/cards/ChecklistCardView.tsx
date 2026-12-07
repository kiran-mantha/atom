import { useState } from 'react';
import { CheckSquare, Plus, Square, Trash2 } from 'lucide-react';
import type { ChecklistItem } from '@atom/shared';

interface Props {
  cardId: string;
  items: ChecklistItem[];
  selectedIds: string[];
  onSelectItem: (cardId: string, itemId: string, multi: boolean) => void;
}

export function ChecklistCardView({ cardId, items, selectedIds, onSelectItem }: Props) {
  const [filterTag, setFilterTag] = useState<string>('all');
  const [newTitle, setNewTitle] = useState('');

  const filtered = items.filter((i) => filterTag === 'all' || i.tag === filterTag);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const tagToUse = filterTag === 'all' ? 'today' : filterTag;
    await fetch('/api/checklist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: newTitle.trim(), tag: tagToUse })
    });
    setNewTitle('');
  };

  const handleToggle = async (item: ChecklistItem) => {
    await fetch(`/api/checklist/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed: !item.completed })
    });
  };

  const handleDelete = async (itemId: string) => {
    await fetch(`/api/checklist/${itemId}`, { method: 'DELETE' });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {['all', 'today', 'work', 'errands'].map((tag) => (
          <button
            key={tag}
            type="button"
            className={`filter-chip ${filterTag === tag ? 'active' : ''}`}
            onClick={() => setFilterTag(tag)}
          >
            {tag}
          </button>
        ))}
      </div>

      <form onSubmit={handleAdd} style={{ display: 'flex', gap: 6 }}>
        <input
          className="hud-input"
          placeholder={
            filterTag === 'all' ? 'Add task...' : `Add task to ${filterTag}...`
          }
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
        />
        <button type="submit" className="hud-btn primary" title="Add item">
          <Plus size={14} />
        </button>
      </form>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {filtered.length === 0 && (
          <div style={{ color: 'var(--on-surface-variant)', fontSize: 12, padding: '8px 0' }}>
            No checklist items in "{filterTag}".
          </div>
        )}
        {filtered.map((item) => {
          const isSelected = selectedIds.includes(item.id);
          return (
            <div
              key={item.id}
              className={`item-row ${isSelected ? 'selected' : ''}`}
              onClick={(e) => onSelectItem(cardId, item.id, e.ctrlKey || e.metaKey)}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  void handleToggle(item);
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: item.completed ? 'var(--success)' : 'var(--primary)',
                  cursor: 'pointer',
                  padding: 0,
                  marginTop: 1
                }}
                aria-label="Toggle completed"
              >
                {item.completed ? <CheckSquare size={16} /> : <Square size={16} />}
              </button>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 13,
                    textDecoration: item.completed ? 'line-through' : 'none',
                    color: item.completed ? 'var(--on-surface-variant)' : 'var(--on-surface)'
                  }}
                >
                  {item.title}
                </div>
                <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                  <span className={`badge ${item.tag === 'work' ? 'amber' : 'cyan'}`}>
                    {item.tag}
                  </span>
                  {item.dueDate && (
                    <span className="badge tabular-nums">{item.dueDate}</span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  void handleDelete(item.id);
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--outline)',
                  cursor: 'pointer',
                  padding: 2
                }}
                aria-label="Delete item"
              >
                <Trash2 size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
