import { useEffect } from 'react';
import { ReleaseNotes } from './ReleaseNotes';
import { formatReleaseDate } from '../lib/updater';
import type { UpdateInfo } from '../lib/updater';

interface UpdateModalProps {
  update: UpdateInfo;
  currentVersion: string;
  onDownload: () => void;
  onLater: () => void;
  onSkip: () => void;
}

export function UpdateModal({
  update,
  currentVersion,
  onDownload,
  onLater,
  onSkip
}: UpdateModalProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onLater();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onLater]);

  const published = formatReleaseDate(update.publishedAt);
  const primaryLabel = update.apkUrl ? 'Download Update (.apk)' : 'View release on GitHub';

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/70 px-gutter-md pb-gutter-lg pt-gutter-xl backdrop-blur-sm sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-modal-title"
    >
      <div className="smoked-glass-panel card-expand-anim flex max-h-[85dvh] w-full max-w-[380px] flex-col gap-gutter-md overflow-hidden rounded-lg p-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-dark-primary/40 bg-dark-primary-container/20 text-dark-primary">
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              system_update
            </span>
          </div>
          <div className="min-w-0">
            <h2 id="update-modal-title" className="font-title text-title-sm text-dark-on-surface">
              Update available
            </h2>
            {published && (
              <span className="font-mono text-mono-xs text-dark-on-surface-variant">
                {published}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center justify-center gap-gutter-sm rounded-sm border border-dark-outline-variant/60 px-gutter-md py-gutter-sm font-mono text-mono-xs">
          <span className="text-dark-on-surface-variant">v{currentVersion}</span>
          <span
            className="material-symbols-outlined text-[16px] text-dark-on-surface-variant"
            aria-hidden="true"
          >
            arrow_forward
          </span>
          <span className="rounded-full border border-dark-primary/50 bg-dark-primary-container/20 px-gutter-sm py-0.5 text-dark-primary">
            v{update.version}
          </span>
        </div>

        <div className="max-h-[40dvh] overflow-y-auto no-scrollbar font-body text-body-sm text-dark-on-surface-variant">
          <ReleaseNotes notes={update.notes} />
        </div>

        <div className="flex flex-col gap-gutter-sm">
          <button
            type="button"
            onClick={onDownload}
            className="glass-btn flex w-full items-center justify-center gap-gutter-sm rounded-sm py-2.5 font-label text-label-lg font-semibold text-dark-primary"
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              {update.apkUrl ? 'download' : 'open_in_new'}
            </span>
            {primaryLabel}
          </button>
          <button
            type="button"
            onClick={onLater}
            className="tray-glass-idle flex w-full items-center justify-center rounded-sm py-2.5 font-label text-label-lg text-dark-on-surface"
          >
            Later
          </button>
          <button
            type="button"
            onClick={onSkip}
            className="font-label text-label-sm uppercase tracking-wide text-dark-on-surface-variant hover:text-dark-on-surface"
          >
            Skip this version
          </button>
        </div>
      </div>
    </div>
  );
}
