import { useRef, type ReactNode } from 'react';
import {
  ChevronDown,
  ChevronUp,
  GripVertical,
  Maximize2,
  PanelLeftClose
} from 'lucide-react';
import type { CardLayout } from '@atom/shared';

interface Props {
  layout: CardLayout;
  title: string;
  focused: boolean;
  onFocus: () => void;
  onUpdateLayout: (patch: Partial<CardLayout>) => void;
  children: ReactNode;
}

export function SpatialCardFrame({
  layout,
  title,
  focused,
  onFocus,
  onUpdateLayout,
  children
}: Props) {
  const dragOriginRef = useRef<{
    pointerX: number;
    pointerY: number;
    cardX: number;
    cardY: number;
  } | null>(null);

  const isDocked = layout.zone === 'left_rail';

  const handlePointerDown = (e: React.PointerEvent) => {
    onFocus();
    if (isDocked) return;
    if ((e.target as HTMLElement).closest('button')) return;

    dragOriginRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      cardX: layout.x,
      cardY: layout.y
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragOriginRef.current) return;
    const dx = e.clientX - dragOriginRef.current.pointerX;
    const dy = e.clientY - dragOriginRef.current.pointerY;
    onUpdateLayout({
      x: Math.max(8, dragOriginRef.current.cardX + dx),
      y: Math.max(8, dragOriginRef.current.cardY + dy)
    });
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!dragOriginRef.current) return;
    dragOriginRef.current = null;
    (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
  };

  const style: React.CSSProperties = isDocked
    ? {
        width: '100%',
        height: layout.isCollapsed ? 'auto' : Math.min(570, layout.height),
        flexShrink: 0
      }
    : {
        position: 'absolute',
        left: layout.x,
        top: layout.y,
        width: layout.width,
        maxWidth: 'calc(100% - 32px)',
        height: layout.isCollapsed ? 'auto' : layout.height,
        zIndex: layout.zIndex
      };

  return (
    <section
      className={`spatial-card ${focused ? 'focused' : ''}`}
      style={style}
      onMouseDown={onFocus}
    >
      <header
        className={`spatial-card-header ${!isDocked ? 'draggable' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        <div className="spatial-card-title">
          <GripVertical size={15} color="var(--outline)" />
          <span>{title}</span>
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          <button
            type="button"
            className="hud-btn icon-sm"
            title={isDocked ? 'Undock to free-move stage' : 'Dock to left rail'}
            aria-label={isDocked ? `Undock ${title}` : `Dock ${title}`}
            onClick={() =>
              onUpdateLayout({
                zone: isDocked ? 'canvas' : 'left_rail'
              })
            }
          >
            {isDocked ? <Maximize2 size={13} /> : <PanelLeftClose size={13} />}
          </button>
          <button
            type="button"
            className="hud-btn icon-sm"
            title={layout.isCollapsed ? 'Expand card' : 'Collapse card'}
            aria-label={layout.isCollapsed ? `Expand ${title}` : `Collapse ${title}`}
            onClick={() => onUpdateLayout({ isCollapsed: !layout.isCollapsed })}
          >
            {layout.isCollapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
          </button>
        </div>
      </header>

      {!layout.isCollapsed && <div className="spatial-card-body">{children}</div>}
    </section>
  );
}
