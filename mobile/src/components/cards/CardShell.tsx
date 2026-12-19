import type { ReactNode } from 'react';
import { getTheme } from '../../lib/themes';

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
  headerRight?: ReactNode;
  minimalEditorial?: boolean;
  minimalEditorialSubtitle?: boolean;
  minimalCockpit?: boolean;
  minimalCockpitSubtitle?: boolean;
  minimalCockpitSubtitleClassName?: string;
  minimalBotanical?: boolean;
  minimalBotanicalSubtitle?: boolean;
  minimalCyberpunkSubtitle?: boolean;
  minimalCyberpunkSubtitleClassName?: string;
  swissFlush?: boolean;
  swissEyebrow?: string;
  swissStatLabel?: string;
  swissStatValue?: string;
  swissStatValueClassName?: string;
  kyotoCard?: boolean;
  synthBadge?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}

const SYNTH_HEADERS: Record<string, { channel: string; title: string }> = {
  'Daily Tasks': { channel: 'CH-01 // QUEUE', title: 'DAILY_TASK' },
  'Daily Checklist': { channel: 'CH-01 // QUEUE', title: 'DAILY_TASK' },
  Logs: { channel: 'CH-02 // TAPE LOG', title: 'DAILY_LOGS' },
  'Agenda & Events': { channel: 'CH-03 // SEQUENCER', title: 'AGENDA_EVENTS' },
  Notes: { channel: 'CH-04 // MEMORY BANK', title: 'NOTES_MD' },
  'Atom Chat': { channel: 'CH-05 // GEMINI-3.5-FLASH', title: 'ATOM_CHAT' }
};

export function CardShell({ icon, tone = 'primary', title, subtitle, headerRight, minimalEditorial = false, minimalEditorialSubtitle = false, minimalCockpit = false, minimalCockpitSubtitle = false, minimalCockpitSubtitleClassName = 'text-[#6B7280]', minimalBotanical = false, minimalBotanicalSubtitle = false, minimalCyberpunkSubtitle = false, minimalCyberpunkSubtitleClassName = 'text-[#9D6B82]', swissFlush = false, swissEyebrow, swissStatLabel, swissStatValue, swissStatValueClassName = 'font-bold text-display-lg leading-none text-[#0A0A0A]', kyotoCard = false, synthBadge, onClose, children }: CardShellProps) {
  const styles = TONE_STYLES[tone];
  const themeId =
    typeof document !== 'undefined' ? document.documentElement.dataset.theme : undefined;
  const theme = getTheme(themeId);

  if (theme.id === 'cockpit' && minimalCockpit) {
    return (
      <section className="smoked-glass-panel card-expand-anim flex flex-1 min-h-0 flex-col gap-gutter-md rounded-none p-gutter-md">
        <div className="flex items-center justify-between gap-gutter-sm border-b border-[#232A27] pb-gutter-sm">
          {minimalCockpitSubtitle ? (
            <div>
              <h2 className="font-headline text-title-sm uppercase tracking-widest text-white">
                {title}
              </h2>
              <span className={`font-mono text-[10px] uppercase ${minimalCockpitSubtitleClassName}`}>
                {subtitle}
              </span>
            </div>
          ) : (
            <h2 className="font-headline text-title-sm uppercase tracking-widest text-white">
              {title}
            </h2>
          )}
          {headerRight}
        </div>
        {children}
      </section>
    );
  }

  if (theme.id === 'botanical' && minimalBotanical) {
    if (minimalBotanicalSubtitle) {
      return (
        <section className="card-expand-anim flex min-h-0 flex-1 flex-col gap-gutter-md rounded-[24px] border border-[#DCE2D6] bg-[#FAFBF7] p-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-display-lg-mobile font-bold text-[#1E2D24]">{title}</h2>
              <span className="font-mono text-mono-xs text-[#6B8F71]">{subtitle.toLowerCase()}</span>
            </div>
            {headerRight}
          </div>
          {children}
        </section>
      );
    }
    return (
      <section className="card-expand-anim flex min-h-0 flex-1 flex-col gap-gutter-md rounded-[24px] border border-[#DCE2D6] bg-[#FAFBF7] p-gutter-md">
        <div className="flex items-baseline justify-between gap-gutter-sm">
          <h2 className="font-headline text-display-lg-mobile font-bold text-[#1E2D24]">{title}</h2>
          <span className="font-mono text-mono-xs text-[#6B8F71]">{subtitle.toLowerCase()}</span>
        </div>
        {children}
      </section>
    );
  }

  if (theme.id === 'cyberpunk') {
    return (
      <section className="cyber-chamfer card-expand-anim flex min-h-0 flex-1 flex-col gap-gutter-md border border-[#FF1E56]/40 bg-[#120911] p-gutter-md">
        <header className="flex items-center justify-between gap-gutter-sm border-b border-[#FF1E56]/30 pb-2">
          {minimalCyberpunkSubtitle ? (
            <div>
              <h2 className="font-headline text-headline-lg font-bold uppercase tracking-wider text-[#FFAC41]">
                {title}
              </h2>
              <span className={`font-mono text-[11px] ${minimalCyberpunkSubtitleClassName}`}>
                {subtitle}
              </span>
            </div>
          ) : (
            <h2 className="font-headline text-headline-lg font-bold uppercase tracking-wider text-[#FFAC41]">
              {title}
            </h2>
          )}
          {headerRight ?? (
            <span className="shrink-0 border border-[#FF1E56]/50 bg-[#FF1E56]/20 px-2 py-0.5 font-mono text-[11px] text-[#FF1E56]">
              {subtitle.toUpperCase()}
            </span>
          )}
        </header>
        {children}
      </section>
    );
  }

  if (theme.id === 'editorial' && minimalEditorial) {
    return (
      <section className="smoked-glass-panel card-expand-anim flex flex-1 min-h-0 flex-col gap-gutter-md rounded-lg p-gutter-md">
        <div
          className={`flex justify-between gap-gutter-sm ${
            minimalEditorialSubtitle ? 'items-start' : 'items-baseline'
          }`}
        >
          <div>
            <h2 className="font-headline text-headline-lg text-dark-on-surface">{title}</h2>
            {minimalEditorialSubtitle && (
              <span className="block font-mono text-mono-xs uppercase text-[#A89B8E]">
                {subtitle}
              </span>
            )}
          </div>
          {headerRight}
        </div>
        {children}
      </section>
    );
  }

  if (theme.id === 'niagara' || theme.id === 'eink') {
    return (
      <section className="card-expand-anim flex min-h-0 flex-1 flex-col gap-gutter-md px-1 pt-2">
        <header
          className={`flex items-end justify-between gap-gutter-sm pb-gutter-sm ${
            theme.id === 'niagara' ? '' : 'border-b border-dark-outline-variant/70'
          }`}
        >
          <div>
            <span className="block font-mono text-mono-xs uppercase tracking-widest text-dark-on-surface-variant">
              {subtitle}
            </span>
            <h2 className="font-display text-display-lg-mobile tracking-tight text-dark-on-surface">
              {title}
            </h2>
          </div>
          {headerRight}
          {false && (
            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${title}`}
              className="flex h-8 w-8 items-center justify-center rounded-full text-dark-on-surface-variant transition-colors hover:text-dark-on-surface"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                close
              </span>
            </button>
          )}
        </header>
        {children}
      </section>
    );
  }

  if (theme.id === 'nothing') {
    return (
      <section className="card-expand-anim flex min-h-0 flex-1 flex-col gap-gutter-sm">
        <header className="flex items-center justify-between gap-gutter-sm rounded-2xl bg-[#F4F4F0] p-gutter-md text-[#0D0D0F]">
          <div>
            <span className="block font-mono text-[11px] uppercase tracking-widest text-[#52525B]">
              MODULE // {subtitle}
            </span>
            <h2 className="font-headline text-display-lg-mobile uppercase tracking-wide text-[#0D0D0F]">
              {title}
            </h2>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0D0D0F] text-[#F4F4F0]">
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              {icon}
            </span>
          </div>
        </header>
        <div className="flex min-h-0 flex-1 flex-col gap-3 rounded-2xl border border-dashed border-white/[0.15] bg-[#111114] p-3.5">
          {children}
        </div>
      </section>
    );
  }

  if (theme.id === 'synth') {
    const synthHeader = SYNTH_HEADERS[title] ?? {
      channel: subtitle.toUpperCase(),
      title: title.toUpperCase().replace(/\s+/g, '_')
    };
    return (
      <section className="card-expand-anim flex min-h-0 flex-1 flex-col gap-gutter-md">
        <header className="flex items-center justify-between gap-gutter-sm rounded-md border border-[#383834] bg-[#1D1D1B] p-gutter-md">
          <div className="min-w-0">
            <span className="block font-mono text-[10px] text-[#9A9A92]">{synthHeader.channel}</span>
            <h2 className="truncate font-mono text-headline-md uppercase text-[#F4F3EE]">
              {synthHeader.title}
            </h2>
          </div>
          {synthBadge ?? headerRight}
        </header>
        <div className="flex min-h-0 flex-1 flex-col gap-gutter-md">{children}</div>
      </section>
    );
  }

  if (theme.id === 'kyoto' && kyotoCard) {
    return (
      <section className="card-expand-anim flex min-h-0 flex-1 flex-col gap-gutter-md rounded-[12px] border border-[#2D332B] bg-[#1B1E1A] p-gutter-md">
        {headerRight ? (
          <div className="flex items-start justify-between gap-gutter-sm">
            <div>
              <h1 className="font-headline text-headline-lg text-[#EAE6DF]">{title}</h1>
              <span className="block font-mono text-mono-xs text-[#84A96C]">{subtitle}</span>
            </div>
            {headerRight}
          </div>
        ) : (
          <div className="flex items-baseline justify-between gap-gutter-sm">
            <h1 className="font-headline text-headline-lg text-[#EAE6DF]">{title}</h1>
            <span className="font-mono text-mono-xs text-[#84A96C]">{subtitle}</span>
          </div>
        )}
        {children}
      </section>
    );
  }

  if (theme.id === 'swiss') {
    if (swissFlush) {
      return (
        <section className="card-expand-anim flex min-h-0 flex-1 flex-col bg-white">
          <header className="grid grid-cols-3 border-b-2 border-[#0A0A0A]">
            <div className="col-span-2 border-r border-[#0A0A0A] p-gutter-md">
              <span className="block font-mono text-[10px] uppercase tracking-widest text-[#DC2626]">
                {swissEyebrow ?? `MODULE / ${subtitle}`}
              </span>
              <h2 className="font-headline text-display-lg-mobile font-bold leading-tight tracking-tight text-[#0A0A0A]">
                {title}
              </h2>
            </div>
            <div className="flex flex-col justify-between bg-[#F5F5F5] p-gutter-md">
              <span className="font-mono text-[10px] uppercase text-[#525252]">
                {swissStatLabel ?? 'ACTIVE'}
              </span>
              <span className={swissStatValueClassName}>
                {swissStatValue ?? '00'}
              </span>
            </div>
          </header>
          <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        </section>
      );
    }
    return (
      <section className="card-expand-anim flex min-h-0 flex-1 flex-col border-2 border-[#0A0A0A] bg-white">
        <header className="grid grid-cols-3 border-b-2 border-[#0A0A0A]">
          <div className="col-span-2 border-r border-[#0A0A0A] p-gutter-md">
            <span className="block font-mono text-[10px] uppercase tracking-widest text-[#DC2626]">
              MODULE / {subtitle}
            </span>
            <h2 className="font-headline text-headline-lg font-bold leading-tight tracking-tight text-[#0A0A0A]">
              {title}
            </h2>
          </div>
          <div className="flex items-center justify-center bg-[#F5F5F5] p-gutter-sm">
            <span className="material-symbols-outlined text-headline-md text-[#DC2626]" aria-hidden="true">
              {icon}
            </span>
          </div>
        </header>
        <div className="flex min-h-0 flex-1 flex-col gap-gutter-md p-gutter-md">
          {children}
        </div>
      </section>
    );
  }

  if (theme.id === 'utility') {
    return (
      <section className="card-expand-anim flex min-h-0 flex-1 flex-col bg-[#000000]">
        <header className="flex items-center justify-between border-b border-[#2B3129] bg-[#181B17] px-gutter-md py-2.5">
          <h2 className="font-headline text-title-sm text-[#E2E6ED]">{title}</h2>
          <span className="font-mono text-mono-xs uppercase text-[#9CA3AF]">{subtitle}</span>
        </header>
        <div className="flex min-h-0 flex-1 flex-col gap-gutter-sm p-gutter-md">
          {children}
        </div>
      </section>
    );
  }

  if (theme.id === 'terminal') {
    const termTitle =
      title === 'Daily Tasks'
        ? 'DAILY_CHECKLIST'
        : title === 'Logs'
          ? 'SYSTEM_LOGS'
          : title === 'Agenda & Events'
            ? 'AGENDA_CRON'
            : title === 'Notes'
              ? 'NOTES_MD'
              : title === 'Atom Chat'
                ? 'ATOM_REPL'
                : title.toUpperCase().replace(/\s+/g, '_');
    const termSub = subtitle.toUpperCase().replace(/\s+/g, '_');
    return (
      <section className="smoked-glass-panel card-expand-anim flex flex-1 min-h-0 flex-col gap-gutter-md rounded-none border border-[#10B981]/35 bg-[#070E09] p-3">
        <header className="flex items-center justify-between gap-2 border-b border-[#10B981]/25 pb-2">
          <h2 className="font-mono text-title-sm font-bold text-[#34D399]">// {termTitle}</h2>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] text-[#FBBF24]">
              {termTitle === 'ATOM_REPL' ? subtitle.toUpperCase() : `[${termSub}]`}
            </span>
            {headerRight}
          </div>
        </header>
        {children}
      </section>
    );
  }

  return (
    <section className="smoked-glass-panel card-expand-anim flex flex-1 min-h-0 flex-col gap-gutter-md rounded-lg p-gutter-md">
      <header className="flex items-center justify-between gap-gutter-sm border-b border-dark-outline-variant/60 pb-gutter-sm">
        <div className="flex items-center gap-gutter-sm">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${
              theme.id === 'material'
                ? 'border-[#D0BCFF]/30 bg-[#4F378B]/40 text-[#D0BCFF]'
                : `${styles.ring} ${styles.icon}`
            }`}
          >
            <span className="material-symbols-outlined flex items-center justify-center text-[18px] leading-none" aria-hidden="true">
              {icon}
            </span>
          </div>
          <div>
            <h2 className="font-headline text-headline-md tracking-tight text-dark-on-surface">
              {title}
            </h2>
            <span className="font-mono text-label-sm uppercase text-dark-on-surface-variant">{subtitle}</span>
          </div>
        </div>
        {headerRight}
      </header>
      {children}
    </section>
  );
}
