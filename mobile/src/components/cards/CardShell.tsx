import type { ReactNode } from 'react';

type Tone = 'primary' | 'secondary' | 'tertiary';

const TONE_STYLES: Record<Tone, { ring: string; icon: string }> = {
  primary: {
    ring: 'bg-dark-primary-container/20 border-dark-primary/40',
    icon: 'text-dark-primary'
  },
  secondary: {
    ring: 'bg-dark-secondary/20 border-dark-secondary/40',
    icon: 'text-dark-secondary'
  },
  tertiary: {
    ring: 'bg-dark-tertiary/20 border-dark-tertiary/40',
    icon: 'text-dark-tertiary'
  }
};

interface CardShellProps {
  icon: string;
  tone?: Tone;
  title: string;
  subtitle: string;
  onClose: () => void;
  children: ReactNode;
}

export function CardShell({ icon, tone = 'primary', title, subtitle, onClose, children }: CardShellProps) {
  const styles = TONE_STYLES[tone];
  return (
    <section className="smoked-glass-panel card-expand-anim flex flex-1 min-h-0 flex-col gap-gutter-md rounded-lg p-gutter-md">
      <header className="flex items-center justify-between gap-gutter-sm border-b border-dark-outline-variant/60 pb-gutter-sm">
        <div className="flex items-center gap-gutter-sm">
          <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${styles.ring} ${styles.icon}`}>
            <span className="material-symbols-outlined flex items-center justify-center text-[18px] leading-none" aria-hidden="true">
              {icon}
            </span>
          </div>
          <div>
            <h2 className="font-headline text-headline-md tracking-tight text-dark-on-surface">{title}</h2>
            <span className="font-mono text-label-sm uppercase text-dark-on-surface-variant">{subtitle}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={`Close ${title}`}
          className="smoked-glass-subcard flex h-8 w-8 items-center justify-center rounded-full text-dark-on-surface-variant transition-colors hover:text-dark-on-surface"
        >
          <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
            close
          </span>
        </button>
      </header>
      {children}
    </section>
  );
}
