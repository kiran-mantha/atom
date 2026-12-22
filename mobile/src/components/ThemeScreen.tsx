import { useEffect, useRef, useState } from 'react';
import { THEMES, type ThemeId } from '../lib/themes';

interface ThemeScreenProps {
  activeThemeId: ThemeId;
  onSelect: (themeId: ThemeId) => void;
  onClose: () => void;
  voiceMinimized?: boolean;
}

export function ThemeScreen({ activeThemeId, onSelect, onClose, voiceMinimized = false }: ThemeScreenProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [centeredIndex, setCenteredIndex] = useState(() =>
    Math.max(0, THEMES.findIndex((t) => t.id === activeThemeId))
  );

  // Scroll the active theme into center on mount.
  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    const idx = Math.max(0, THEMES.findIndex((t) => t.id === activeThemeId));
    const child = container.children[idx] as HTMLElement | undefined;
    if (child) {
      child.scrollIntoView({ behavior: 'auto', inline: 'center', block: 'nearest' });
    }
  }, []);

  const scrollToTheme = (index: number) => {
    const container = scrollRef.current;
    const child = container?.children[index] as HTMLElement | undefined;
    if (child) {
      child.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      setCenteredIndex(index);
    }
  };

  const handleScroll = () => {
    const container = scrollRef.current;
    if (!container) return;
    const center = container.scrollLeft + container.clientWidth / 2;
    let bestIdx = 0;
    let bestDist = Infinity;
    Array.from(container.children).forEach((el, idx) => {
      const htmlEl = el as HTMLElement;
      const elCenter = htmlEl.offsetLeft + htmlEl.offsetWidth / 2;
      const dist = Math.abs(elCenter - center);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    });
    setCenteredIndex(bestIdx);
  };

  const focusedTheme = THEMES[centeredIndex] ?? THEMES[0];

  return (
    <div
      className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[430px] flex-col justify-between"
      style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 1rem)' }}
    >
      <header
        className={`sticky top-0 z-30 px-gutter-md pb-gutter-sm ${
          voiceMinimized ? 'pt-1' : 'pt-gutter-md safe-top'
        }`}
        style={
          voiceMinimized
            ? { top: 'calc(env(safe-area-inset-top, 0px) + 66px)' }
            : undefined
        }
      >
        <div className="smoked-glass-panel flex items-center justify-between gap-gutter-sm rounded-lg px-gutter-md py-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back to Configuration"
              className="tray-glass-idle flex h-9 w-9 items-center justify-center rounded-full text-dark-on-surface-variant hover:text-dark-on-surface"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                arrow_back
              </span>
            </button>
            <div>
              <h1 className="font-headline text-headline-md tracking-tight text-dark-on-surface">
                Themes
              </h1>
              <span className="block font-mono text-[10px] uppercase tracking-wider text-dark-on-surface-variant">
                Swipe right to browse · {focusedTheme.code} / 15
              </span>
            </div>
          </div>
          <span className="rounded-full border border-dark-primary/40 bg-dark-primary-container/20 px-2.5 py-0.5 font-mono text-label-sm uppercase text-dark-primary">
            {focusedTheme.scheme}
          </span>
        </div>
      </header>

      {/* Horizontal Stitch Design Showcase */}
      <main className="flex flex-1 flex-col justify-center gap-3 overflow-hidden py-2">
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="no-scrollbar flex snap-x snap-mandatory items-center gap-4 overflow-x-auto px-[calc(50%-132px)] py-2"
        >
          {THEMES.map((theme) => {
            const isActive = theme.id === activeThemeId;
            return (
              <div
                key={theme.id}
                className="flex w-[264px] shrink-0 snap-center flex-col gap-2.5"
              >
                <button
                  type="button"
                  onClick={() => onSelect(theme.id)}
                  aria-pressed={isActive}
                  className={`group relative overflow-hidden rounded-lg border-2 text-left transition-all ${
                    isActive
                      ? 'border-dark-primary shadow-[0_0_28px_rgb(var(--c-primary)/0.35)]'
                      : 'border-dark-outline-variant/70 opacity-90 hover:opacity-100'
                  }`}
                >
                  <div className="relative h-[450px] w-full overflow-hidden bg-dark-surface-container-lowest">
                    <img
                      src={`/themes/theme-${theme.code}.png`}
                      alt={`${theme.name} Stitch preview`}
                      loading="lazy"
                      className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                    <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-black/70 via-black/30 to-transparent p-2.5">
                      <span className="rounded-full bg-black/75 px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                        THEME {theme.code}
                      </span>
                      {isActive && (
                        <span className="flex items-center gap-1 rounded-full bg-dark-primary px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-dark-on-primary">
                          <span className="material-symbols-outlined text-[12px]" aria-hidden="true">
                            check
                          </span>
                          Active
                        </span>
                      )}
                    </div>
                  </div>
                </button>

                <div className="smoked-glass-panel flex items-center justify-between gap-2 rounded-md px-3 py-2.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-headline text-title-sm text-dark-on-surface">
                        {theme.name}
                      </span>
                    </div>
                    <span className="block truncate font-mono text-[10px] text-dark-on-surface-variant">
                      {theme.subtitle}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelect(theme.id)}
                    className={`shrink-0 rounded-sm px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider transition-colors ${
                      isActive
                        ? 'bg-dark-primary text-dark-on-primary'
                        : 'glass-btn text-dark-primary'
                    }`}
                  >
                    {isActive ? 'Applied' : 'Apply'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Quick-jump code strip */}
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto px-gutter-md py-1">
          {THEMES.map((theme, idx) => {
            const isActive = theme.id === activeThemeId;
            const isCentered = idx === centeredIndex;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => scrollToTheme(idx)}
                className={`shrink-0 rounded-full border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                  isActive
                    ? 'border-dark-primary bg-dark-primary text-dark-on-primary font-bold'
                    : isCentered
                      ? 'border-dark-primary/60 bg-dark-primary/15 text-dark-primary'
                      : 'border-dark-outline-variant/60 text-dark-on-surface-variant'
                }`}
              >
                {theme.code}
              </button>
            );
          })}
        </div>
      </main>
    </div>
  );
}
