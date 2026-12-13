import { useEffect, useState } from 'react';
import { THEMES, type ThemeDefinition, type ThemeId } from '../lib/themes';

type SchemeFilter = 'all' | 'dark' | 'light';

interface ThemeGalleryProps {
  activeThemeId: ThemeId;
  onSelect: (themeId: ThemeId) => void;
}

function ThemeTile({
  theme,
  active,
  onSelect
}: {
  theme: ThemeDefinition;
  active: boolean;
  onSelect: () => void;
}) {
  const [bg, surface, primary, secondary] = theme.swatches;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={active}
      className={`group relative flex flex-col gap-2 rounded-md border p-2.5 text-left transition-all ${
        active
          ? 'border-dark-primary bg-dark-primary/10 ring-1 ring-dark-primary/60'
          : 'smoked-glass-subcard hover:border-dark-primary/50'
      }`}
    >
      {/* Mini visual preview bar */}
      <div
        className="flex h-9 w-full items-center justify-between overflow-hidden rounded-sm border px-2"
        style={{
          backgroundColor: bg,
          borderColor: active ? primary : 'rgba(128,128,128,0.28)'
        }}
      >
        <div className="flex items-center gap-1">
          <span
            className="h-3.5 w-3.5 rounded-full border border-white/15"
            style={{ backgroundColor: surface }}
          />
          <span
            className="h-3.5 w-3.5 rounded-full border border-white/15"
            style={{ backgroundColor: primary }}
          />
          <span
            className="h-3.5 w-3.5 rounded-full border border-white/15"
            style={{ backgroundColor: secondary }}
          />
        </div>
        <span
          className="font-mono text-[10px] font-medium uppercase tracking-wider"
          style={{ color: primary }}
        >
          {theme.code}
        </span>
      </div>

      <div className="flex items-start justify-between gap-1">
        <div className="min-w-0">
          <span className="block truncate font-title text-body-sm font-semibold text-dark-on-surface">
            {theme.name}
          </span>
          <span className="block truncate font-mono text-[10px] text-dark-on-surface-variant">
            {theme.subtitle}
          </span>
        </div>
        {active && (
          <span
            className="material-symbols-outlined shrink-0 text-[16px] text-dark-primary"
            aria-hidden="true"
          >
            check_circle
          </span>
        )}
      </div>
    </button>
  );
}

export function ThemeGallery({ activeThemeId, onSelect }: ThemeGalleryProps) {
  const [filter, setFilter] = useState<SchemeFilter>('all');

  const filtered = THEMES.filter((t) => filter === 'all' || t.scheme === filter);

  return (
    <div className="flex flex-col gap-gutter-sm">
      <div className="flex items-center gap-1.5">
        {(['all', 'dark', 'light'] as SchemeFilter[]).map((key) => {
          const isSelected = filter === key;
          const count =
            key === 'all'
              ? THEMES.length
              : THEMES.filter((t) => t.scheme === key).length;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-full border px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider transition-colors ${
                isSelected
                  ? 'border-dark-primary bg-dark-primary-container/25 text-dark-primary'
                  : 'border-dark-outline-variant/60 text-dark-on-surface-variant hover:text-dark-on-surface'
              }`}
            >
              {key} ({count})
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {filtered.map((theme) => (
          <ThemeTile
            key={theme.id}
            theme={theme}
            active={theme.id === activeThemeId}
            onSelect={() => onSelect(theme.id)}
          />
        ))}
      </div>
    </div>
  );
}

interface ThemeDrawerProps {
  open: boolean;
  activeThemeId: ThemeId;
  onSelect: (themeId: ThemeId) => void;
  onClose: () => void;
}

export function ThemeDrawer({ open, activeThemeId, onSelect, onClose }: ThemeDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[75] flex items-end justify-center bg-black/55 px-2.5 pt-16 backdrop-blur-sm sm:items-center"
      style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 1rem)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Theme Switcher"
      onClick={onClose}
    >
      <div
        className="smoked-glass-panel card-expand-anim flex max-h-[78dvh] w-full max-w-[410px] flex-col gap-gutter-md overflow-hidden rounded-lg p-gutter-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-gutter-sm border-b border-dark-outline-variant/60 pb-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <div className="flex h-8 w-8 items-center justify-center rounded-full border border-dark-primary/40 bg-dark-primary-container/20 text-dark-primary">
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                palette
              </span>
            </div>
            <div>
              <h2 className="font-headline text-headline-md text-dark-on-surface">Themes</h2>
              <span className="font-mono text-mono-xs text-dark-on-surface-variant">
                16 styles · instant switch
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close theme switcher"
            className="smoked-glass-subcard flex h-8 w-8 items-center justify-center rounded-full text-dark-on-surface-variant hover:text-dark-on-surface"
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1">
          {THEMES.map((theme) => {
            const isActive = theme.id === activeThemeId;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => onSelect(theme.id)}
                aria-pressed={isActive}
                className={`flex w-[168px] shrink-0 snap-center flex-col gap-1.5 rounded-md border p-1.5 text-left transition-all ${
                  isActive
                    ? 'border-dark-primary bg-dark-primary/10 ring-1 ring-dark-primary/60'
                    : 'smoked-glass-subcard hover:border-dark-primary/50'
                }`}
              >
                <div className="relative h-[260px] w-full overflow-hidden rounded-sm bg-dark-surface-container-lowest">
                  <img
                    src={`/themes/theme-${theme.code}.png`}
                    alt={`${theme.name} preview`}
                    loading="lazy"
                    className="h-full w-full object-cover object-top"
                  />
                  <span className="absolute left-1.5 top-1.5 rounded-full bg-black/75 px-1.5 py-0.5 font-mono text-[9px] text-white">
                    {theme.code}
                  </span>
                  {isActive && (
                    <span className="absolute right-1.5 top-1.5 rounded-full bg-dark-primary px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-dark-on-primary">
                      Active
                    </span>
                  )}
                </div>
                <span className="truncate font-title text-body-sm font-semibold text-dark-on-surface">
                  {theme.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
