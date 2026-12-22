import { useState } from 'react';
import type { AgendaEvent } from '../../lib/types';
import { CardShell } from './CardShell';

function formatDay(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }).toLowerCase();
}

function formatSynthDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const weekday = date.toLocaleDateString(undefined, { weekday: 'short' }).toUpperCase();
  const month = date.toLocaleDateString(undefined, { month: 'short' }).toUpperCase();
  return `${weekday}, ${String(date.getDate()).padStart(2, '0')} ${month}`;
}

function formatEditorialDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const weekday = date.toLocaleDateString(undefined, { weekday: 'short' }).toUpperCase();
  const month = date.toLocaleDateString(undefined, { month: 'short' }).toUpperCase();
  return `${weekday}, ${date.getDate()} ${month}`;
}

function formatCockpitParts(iso: string): { day: string; clock: string; meridiem: string } {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return { day: '', clock: '', meridiem: '' };
  const day = date.toLocaleDateString(undefined, { weekday: 'short' }).toUpperCase();
  const hours24 = date.getHours();
  const meridiem = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const clock = `${String(hours12).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  return { day, clock, meridiem };
}

function formatEnd(iso: string, durationMinutes: number): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Date(date.getTime() + durationMinutes * 60_000)
    .toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit'
    })
    .toLowerCase();
}

function defaultStart(): string {
  const date = new Date(Date.now() + 60 * 60_000);
  date.setMinutes(date.getMinutes() < 30 ? 30 : 0);
  date.setSeconds(0, 0);
  if (date.getMinutes() === 0) date.setHours(date.getHours() + 1);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

interface AgendaCardViewProps {
  events: AgendaEvent[];
  onAdd: (title: string, startIso: string, durationMinutes: number) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export function AgendaCardView({ events, onAdd, onDelete, onClose }: AgendaCardViewProps) {
  const [title, setTitle] = useState('');
  const [start, setStart] = useState(defaultStart);
  const [duration, setDuration] = useState(60);
  const [open, setOpen] = useState(false);

  const now = Date.now();
  const upcoming = events.filter((event) => new Date(event.startIso).getTime() >= now);
  const sorted = [
    ...upcoming.sort((a, b) => new Date(a.startIso).getTime() - new Date(b.startIso).getTime()),
    ...events
      .filter((event) => new Date(event.startIso).getTime() < now)
      .sort((a, b) => new Date(b.startIso).getTime() - new Date(a.startIso).getTime())
  ];

  const isUtility =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'utility';
  const isBrutalist =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'brutalist';
  const isNiagara =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'niagara';
  const isNothing =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'nothing';
  const isSpatial =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'spatial';
  const isTerminal =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'terminal';
  const isEink =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'eink';
  const isMaterial =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'material';
  const isEditorial =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'editorial';
  const isCockpit =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'cockpit';
  const isSynth =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'synth';
  const isBotanical =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'botanical';
  const isCyberpunk =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'cyberpunk';
  const isSwiss =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'swiss';
  const isKyoto =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'kyoto';
  const monthBadge = (sorted[0] ? new Date(sorted[0].startIso) : new Date())
    .toLocaleString(undefined, { month: 'short' })
    .toUpperCase();

  const submit = () => {
    const value = title.trim();
    const parsed = new Date(start);
    if (!value || Number.isNaN(parsed.getTime())) return;
    onAdd(value, parsed.toISOString(), duration);
    setTitle('');
    setStart(defaultStart());
    setOpen(false);
  };

  return (
    <CardShell
      icon="calendar_today"
      tone="secondary"
      title={isCockpit ? 'Agenda & Waypoints' : 'Agenda & Events'}
      subtitle={isKyoto ? `${String(upcoming.length).padStart(2, '0')} upcoming` : `${upcoming.length} Upcoming`}
      kyotoCard={isKyoto}
      minimalEditorial={isEditorial}
      minimalCockpit={isCockpit}
      minimalBotanical={isBotanical}
      swissFlush={isSwiss}
      swissEyebrow="03 / AGENDA"
      swissStatLabel="UPCOMING"
      swissStatValue={String(upcoming.length).padStart(2, '0')}
      synthBadge={
        isSynth ? (
          <div className="shrink-0 rounded-sm border border-[#44443E] bg-[#2C2C28] px-3 py-1 font-mono text-headline-md text-[#FF5500]">
            {String(upcoming.length).padStart(2, '0')}
          </div>
        ) : undefined
      }
      headerRight={
        isCyberpunk ? (
          <span className="shrink-0 border border-[#FF1E56]/50 bg-[#FF1E56]/20 px-2 py-0.5 font-mono text-[11px] text-[#FF1E56]">
            {String(upcoming.length).padStart(2, '0')} UPCOMING
          </span>
        ) : isSpatial ? (
          <span className="rounded-full border border-[#C084FC]/40 bg-[#C084FC]/20 px-2.5 py-1 font-mono text-label-sm uppercase text-[#E9D5FF]">
            {monthBadge}
          </span>
        ) : isCockpit ? (
          <span className="font-mono text-[10px] uppercase text-[#F59E0B]">
            {upcoming.length} UPCOMING
          </span>
        ) : isEditorial ? (
          <span className="font-mono text-mono-xs uppercase text-[#D4A373]">
            {upcoming.length} Upcoming
          </span>
        ) : undefined
      }
      onClose={onClose}
    >
      {open ? (
        <form
          className={
            isSwiss
              ? 'flex flex-col gap-gutter-sm border-b border-[#0A0A0A] bg-[#F5F5F5] p-gutter-md'
              : isKyoto
              ? 'flex flex-col gap-3 rounded-[6px] border border-[#2F352C] bg-[#212520] p-gutter-md'
              : isCyberpunk
              ? 'flex flex-col gap-gutter-sm border border-[#FF1E56]/40 bg-[#1A0D18] p-gutter-md'
              : isSynth
              ? 'te-key flex flex-col gap-gutter-sm rounded-sm border border-[#C5C1B8] bg-[#F5F4F0] p-gutter-md'
              : isNothing
              ? 'flex flex-col gap-3 rounded-xl border border-dashed border-white/[0.15] bg-[#161618] p-3.5'
              : isCockpit
                ? 'flex flex-col gap-gutter-sm rounded-none border border-[#232A27] bg-[#161D1A] p-gutter-md'
                : 'smoked-glass-subcard flex flex-col gap-gutter-sm rounded-sm p-gutter-md'
          }
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <label className="flex flex-col gap-gutter-xs">
            <span
              className={
                isSwiss
                  ? 'font-mono text-[10px] uppercase text-[#525252]'
                  : isKyoto
                  ? 'font-mono text-[10px] uppercase text-[#B9B4AA]'
                  : isCyberpunk
                  ? 'font-mono text-[10px] uppercase text-[#9D6B82]'
                  : isSynth
                  ? 'font-mono text-[10px] font-bold uppercase text-[#52524D]'
                  : isNothing
                  ? 'font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]'
                  : isCockpit
                    ? 'font-mono text-[10px] uppercase text-[#9CA3AF]'
                    : 'font-mono text-label-sm uppercase text-dark-on-surface-variant'
              }
            >
              Title
            </span>
            <input
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={
                isSwiss
                  ? 'Enter a title...'
                  : isKyoto
                  ? 'Enter a title'
                  : isCyberpunk
                  ? 'ENTER TITLE...'
                  : isSynth
                  ? 'ENTER TITLE...'
                  : isCockpit
                  ? 'ENTER DESIGNATION...'
                  : 'Enter a title'
              }
              maxLength={120}
              className={
                isSwiss
                  ? 'rounded-none border border-[#0A0A0A] bg-white px-2.5 py-2 font-body text-body-sm text-[#0A0A0A] placeholder:text-[#737373] focus:outline-none'
                  : isKyoto
                  ? 'rounded-[6px] border border-[#2F352C] bg-[#141613] px-3 py-2 font-body text-body-sm text-[#EAE6DF] placeholder:text-[#6E736B] focus:border-[#84A96C] focus:outline-none'
                  : isCyberpunk
                  ? 'border border-[#FF1E56]/40 bg-[#09060A] px-3 py-2 font-mono text-body-sm text-white placeholder:text-[#7F3D57] focus:border-[#FFAC41] focus:outline-none'
                  : isSynth
                  ? 'rounded-sm border border-[#C5C1B8] bg-white px-3 py-2.5 font-mono text-body-sm text-[#1C1C1A] placeholder:text-[#787670] focus:border-[#FF5500] focus:outline-none'
                  : isNothing
                  ? 'rounded-xl border border-white/[0.15] bg-[#0D0D0F] px-3.5 py-2.5 font-body text-body-sm text-[#F4F4F0] placeholder:text-[#71717A] focus:border-[#D71921] focus:outline-none'
                  : isCockpit
                    ? 'rounded-none border border-[#232A27] bg-[#0B0E0D] px-3 py-2 font-mono text-body-sm text-white placeholder:text-[#4B5563] focus:border-[#F59E0B] focus:outline-none'
                    : 'recessed-glass-input rounded-sm px-gutter-md py-gutter-sm text-body-sm text-dark-on-surface focus:border-dark-primary focus:outline-none'
              }
            />
          </label>
          <div className="flex gap-gutter-sm">
            <label className="flex flex-1 flex-col gap-gutter-xs">
              <span
                className={
                  isSwiss
                    ? 'font-mono text-[10px] uppercase text-[#525252]'
                    : isKyoto
                    ? 'font-mono text-[10px] uppercase text-[#B9B4AA]'
                    : isCyberpunk
                    ? 'font-mono text-[10px] uppercase text-[#9D6B82]'
                    : isSynth
                    ? 'font-mono text-[10px] font-bold uppercase text-[#52524D]'
                    : isNothing
                    ? 'font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]'
                    : isCockpit
                      ? 'font-mono text-[10px] uppercase text-[#9CA3AF]'
                      : 'font-mono text-label-sm uppercase text-dark-on-surface-variant'
                }
              >
                Start
              </span>
              <input
                type="datetime-local"
                value={start}
                onChange={(event) => setStart(event.target.value)}
                className={
                  isSwiss
                    ? 'rounded-none border border-[#0A0A0A] bg-white px-2.5 py-2 font-body text-body-sm text-[#0A0A0A] focus:outline-none'
                    : isKyoto
                    ? 'rounded-[6px] border border-[#2F352C] bg-[#141613] px-2.5 py-2 font-body text-body-sm text-[#EAE6DF] focus:border-[#84A96C] focus:outline-none'
                    : isCyberpunk
                    ? 'border border-[#FF1E56]/40 bg-[#09060A] px-2.5 py-2 font-mono text-body-sm text-white focus:border-[#FFAC41] focus:outline-none'
                    : isSynth
                    ? 'rounded-sm border border-[#C5C1B8] bg-white px-2.5 py-2 font-mono text-body-sm text-[#1C1C1A] focus:border-[#FF5500] focus:outline-none'
                    : isNothing
                    ? 'rounded-xl border border-white/[0.15] bg-[#0D0D0F] px-3 py-2.5 font-body text-body-sm text-[#F4F4F0] focus:border-[#D71921] focus:outline-none'
                    : isCockpit
                      ? 'rounded-none border border-[#232A27] bg-[#0B0E0D] px-2.5 py-2 font-mono text-body-sm text-white focus:border-[#F59E0B] focus:outline-none'
                      : 'recessed-glass-input rounded-sm px-gutter-sm py-gutter-sm font-body text-body-sm text-dark-on-surface focus:border-dark-primary focus:outline-none'
                }
              />
            </label>
            <label className="flex w-[92px] flex-col gap-gutter-xs">
              <span
                className={
                  isSwiss
                    ? 'font-mono text-[10px] uppercase text-[#525252]'
                    : isKyoto
                    ? 'font-mono text-[10px] uppercase text-[#B9B4AA]'
                    : isCyberpunk
                    ? 'font-mono text-[10px] uppercase text-[#9D6B82]'
                    : isSynth
                    ? 'font-mono text-[10px] font-bold uppercase text-[#52524D]'
                    : isNothing
                    ? 'font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]'
                    : isCockpit
                      ? 'font-mono text-[10px] uppercase text-[#9CA3AF]'
                      : 'font-mono text-label-sm uppercase text-dark-on-surface-variant'
                }
              >
                Min
              </span>
              <input
                type="number"
                min={5}
                max={1440}
                step={5}
                value={duration}
                onChange={(event) => setDuration(Number(event.target.value))}
                className={
                  isSwiss
                    ? 'rounded-none border border-[#0A0A0A] bg-white px-2.5 py-2 font-body text-body-sm text-[#0A0A0A] focus:outline-none'
                    : isKyoto
                    ? 'rounded-[6px] border border-[#2F352C] bg-[#141613] px-2.5 py-2 font-body text-body-sm text-[#EAE6DF] focus:border-[#84A96C] focus:outline-none'
                    : isCyberpunk
                    ? 'border border-[#FF1E56]/40 bg-[#09060A] px-2.5 py-2 font-mono text-body-sm text-white focus:border-[#FFAC41] focus:outline-none'
                    : isSynth
                    ? 'rounded-sm border border-[#C5C1B8] bg-white px-2.5 py-2 font-mono text-body-sm text-[#1C1C1A] focus:border-[#FF5500] focus:outline-none'
                    : isNothing
                    ? 'rounded-xl border border-white/[0.15] bg-[#0D0D0F] px-3 py-2.5 font-body text-body-sm text-[#F4F4F0] focus:border-[#D71921] focus:outline-none'
                    : isCockpit
                      ? 'rounded-none border border-[#232A27] bg-[#0B0E0D] px-2.5 py-2 font-mono text-body-sm text-white focus:border-[#F59E0B] focus:outline-none'
                      : 'recessed-glass-input rounded-sm px-gutter-sm py-gutter-sm font-body text-body-sm text-dark-on-surface focus:border-dark-primary focus:outline-none'
                }
              />
            </label>
          </div>
          <div className="flex gap-gutter-sm">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className={
                isSwiss
                  ? 'flex-1 border border-[#0A0A0A] bg-white py-2 font-mono text-[10px] uppercase text-[#0A0A0A] transition-colors hover:bg-[#F5F5F5]'
                  : isKyoto
                  ? 'flex-1 rounded-[6px] border border-[#2F352C] bg-[#141613] py-2 font-label text-label-lg text-[#B9B4AA] transition-colors hover:text-[#EAE6DF]'
                  : isCyberpunk
                  ? 'flex-1 border border-[#FF1E56]/40 bg-[#09060A] py-2 font-mono text-[10px] uppercase text-[#FFAC41]'
                  : isSynth
                  ? 'flex-1 rounded-sm border border-[#C5C1B8] bg-[#F5F4F0] py-2 font-mono text-[10px] uppercase text-[#4A4A45]'
                  : isNothing
                  ? 'flex-1 rounded-xl border border-white/[0.15] py-2.5 font-mono text-[11px] uppercase text-[#A1A1AA] transition-colors hover:text-[#F4F4F0]'
                  : isCockpit
                    ? 'flex-1 rounded-none border border-[#232A27] bg-[#0B0E0D] py-2 font-mono text-[10px] uppercase text-[#9CA3AF] transition-colors hover:text-white'
                    : 'flex-1 rounded-sm border border-dark-outline-variant py-2 font-label text-label-lg text-dark-on-surface-variant'
              }
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!title.trim()}
              className={
                isSwiss
                  ? 'flex-1 bg-[#0A0A0A] py-2 font-mono text-[10px] font-medium uppercase text-white transition-colors hover:bg-[#171717] disabled:opacity-40'
                  : isKyoto
                  ? 'flex-1 rounded-[6px] bg-[#84A96C] py-2 font-label text-label-lg font-medium text-[#141613] transition-colors hover:bg-[#93B87B] disabled:opacity-40'
                  : isCyberpunk
                  ? 'flex-1 bg-[#FFAC41] py-2 font-mono text-[10px] font-bold uppercase text-[#09060A] transition-colors disabled:opacity-40'
                  : isSynth
                  ? 'te-key-orange flex-1 rounded-sm bg-[#FF5500] py-2 font-mono text-[10px] font-bold uppercase text-white transition-colors disabled:opacity-40'
                  : isNothing
                  ? 'flex-1 rounded-xl bg-[#F4F4F0] py-2.5 font-mono text-[11px] uppercase font-bold text-[#0D0D0F] transition-colors disabled:opacity-40'
                  : isCockpit
                    ? 'flex-1 rounded-none bg-[#F59E0B] py-2 font-mono text-[10px] font-bold uppercase text-[#0B0E0D] transition-colors hover:bg-[#D98E0A] disabled:opacity-40'
                    : 'flex-1 rounded-sm bg-dark-secondary/25 py-2 font-label text-label-lg font-semibold text-dark-secondary disabled:opacity-40'
              }
            >
              {isSwiss ? 'Add Event' : isSynth ? 'ADD BLOCK' : isCockpit ? 'Add Block' : 'Add Event'}
            </button>
          </div>
        </form>
      ) : isSwiss ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex w-full items-center justify-center gap-2 border-b border-[#0A0A0A] bg-[#F5F5F5] px-gutter-md py-3 font-mono text-[11px] uppercase text-[#0A0A0A] transition-colors hover:bg-[#ECECEC]"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            add
          </span>
          <span>Schedule a block</span>
        </button>
      ) : isKyoto ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex w-full items-center justify-center gap-2 rounded-[6px] border border-dashed border-[#4A5345] bg-[#141613] px-4 py-2.5 text-body-sm text-[#84A96C] transition-colors hover:border-[#84A96C]"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            add
          </span>
          <span>Schedule a block</span>
        </button>
      ) : isCyberpunk ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex w-full items-center justify-center gap-2 border border-dashed border-[#FFAC41]/60 bg-[#09060A] py-2.5 font-mono text-[11px] text-[#FFAC41] transition-colors hover:border-[#FFAC41]"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            add
          </span>
          <span>SCHEDULE_BLOCK</span>
        </button>
      ) : isBotanical ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex w-full items-center justify-center gap-2 rounded-full border border-dashed border-[#8CA693] bg-[#F3F4EE] px-4 py-2.5 text-body-sm text-[#2F4F3E] transition-colors hover:border-[#2F4F3E]"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            add
          </span>
          <span>Schedule a block</span>
        </button>
      ) : isSynth ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="te-key flex w-full items-center justify-center gap-2 rounded-sm border border-dashed border-[#8C8980] bg-[#F5F4F0] py-2.5 font-mono text-[11px] font-bold text-[#1C1C1A] transition-colors hover:border-[#FF5500]"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            add
          </span>
          <span>SCHEDULE BLOCK</span>
        </button>
      ) : isNothing ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-white/25 bg-[#18181B] px-4 py-3 font-mono text-[12px] text-[#F4F4F0] transition-colors hover:border-white/40"
        >
          <span className="material-symbols-outlined text-[18px] text-[#D71921]" aria-hidden="true">
            add
          </span>
          <span>Schedule a block</span>
        </button>
      ) : isCockpit ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex w-full items-center justify-center gap-2 rounded-none border border-dashed border-[#F59E0B]/50 bg-[#0B0E0D] py-2.5 font-mono text-[11px] text-[#F59E0B] transition-colors hover:border-[#F59E0B] hover:bg-[#F59E0B]/10"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            add
          </span>
          <span>SCHEDULE BLOCK</span>
        </button>
      ) : isUtility ? (
        <div className="-mx-gutter-md -mt-gutter-md border-b border-[#2B3129] bg-[#141713] p-gutter-md">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-none border border-dashed border-[#444D40] bg-[#121512] px-4 py-2.5 text-body-sm font-medium text-[#E5E9E3] transition-colors hover:border-[#84CC16]"
          >
            <span className="font-mono font-bold text-[#84CC16]">+</span>
            <span>Schedule a block</span>
          </button>
        </div>
      ) : isNiagara ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 px-4 py-3 text-body-sm font-medium text-[#CBD5E1] transition-colors hover:border-[#86EFAC]/50"
        >
          <span className="font-mono text-[#86EFAC]">+</span>
          <span>Schedule a block</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={
            isTerminal
              ? 'flex w-full items-center justify-center border border-dashed border-[#10B981]/35 bg-[#030604] py-2 font-mono text-[11px] font-bold text-[#34D399] transition-colors hover:border-[#34D399]'
              : isSpatial
                ? 'flex w-full items-center justify-center gap-2 rounded-full border border-dashed border-white/25 bg-white/5 px-4 py-2.5 text-body-sm text-[#E9D5FF] transition-colors hover:bg-white/10'
                : isEink
                  ? 'recessed-glass-input flex w-full items-center justify-center gap-gutter-sm rounded-sm py-2.5 font-label text-label-lg text-dark-on-surface-variant transition-colors hover:border-dark-secondary hover:text-dark-secondary'
                  : isBrutalist
                    ? 'flex items-center justify-center gap-gutter-sm rounded-sm border-2 border-dashed border-[#111111] bg-[#FFF8EE] py-2.5 font-label text-label-lg text-[#111111] transition-colors hover:bg-[#FDE047]/30'
                    : isEditorial
                      ? 'flex w-full items-center justify-center gap-2 rounded-md border border-dashed border-[#6B5A4E] bg-[#14100E] px-4 py-2.5 text-body-sm text-[#D4A373] transition-colors hover:border-[#D4A373]'
                      : 'flex items-center justify-center gap-gutter-sm rounded-sm border border-dashed border-dark-outline-variant py-2.5 font-label text-label-lg text-dark-on-surface-variant transition-colors hover:border-dark-secondary hover:text-dark-secondary'
          }
        >
          {isTerminal ? (
            '[+ SCHEDULE_BLOCK]'
          ) : (
            <>
              <span
                className={`material-symbols-outlined ${isEditorial ? 'text-[18px]' : 'text-title-sm'}`}
                aria-hidden="true"
              >
                add
              </span>
              Schedule a block
            </>
          )}
        </button>
      )}

      <div
        className={`no-scrollbar flex flex-1 min-h-0 flex-col overflow-y-auto ${
          isSwiss
            ? 'divide-y divide-[#0A0A0A]'
            : isUtility
            ? '-mx-gutter-md divide-y divide-[#252A23]'
            : isCockpit
              ? 'gap-gutter-xs'
              : isNothing
                ? 'gap-2.5'
                : 'gap-gutter-sm'
        }`}
      >
        {sorted.length === 0 && (
          <p
            className={
              isSwiss
                ? 'py-gutter-lg text-center font-body text-body-sm text-[#525252]'
                : isCyberpunk
                ? 'py-gutter-lg text-center font-mono text-[11px] uppercase text-[#9D6B82]'
                : isBotanical
                ? 'py-gutter-lg text-center font-body text-body-sm text-[#6B8F71]'
                : isSynth
                ? 'py-gutter-lg text-center font-mono text-[11px] uppercase text-[#787670]'
                : isNothing
                ? 'py-gutter-lg text-center font-body text-body-sm text-[#71717A]'
                : 'py-gutter-lg text-center font-body text-body-sm text-dark-on-surface-variant'
            }
          >
            Nothing scheduled. Add a block above, or say “put gym at 7pm tomorrow” in Voice or Chat.
          </p>
        )}
        {sorted.map((event, idx) => {
          const isPast = new Date(event.startIso).getTime() < now;
          const cockpit = formatCockpitParts(event.startIso);
          return (
            <div
              key={event.id}
              className={`${
                isSwiss
                  ? 'flex items-center gap-4 px-gutter-md py-4'
                  : isKyoto
                  ? 'flex items-center gap-3 rounded-[6px] border border-[#2F352C] bg-[#212520] p-3'
                  : isBotanical
                  ? 'flex items-center gap-3 rounded-[16px] bg-[#F3F4EE] p-3.5'
                  : isCyberpunk
                  ? `flex items-center gap-3 border-l-4 bg-[#1A0D18] p-3 ${
                      idx % 2 === 0 ? 'border-[#FF1E56]' : 'border-[#FFAC41]'
                    }`
                  : isSynth
                  ? 'te-key flex items-center gap-3 rounded-sm border border-[#C5C1B8] bg-[#F5F4F0] p-3'
                  : isCockpit
                  ? `flex items-center gap-3 border-l-2 bg-[#161D1A] p-3 ${
                      idx % 2 === 0 ? 'border-[#F59E0B]' : 'border-[#10B981]'
                    }`
                  : isNothing
                    ? 'flex items-center justify-between gap-3 rounded-xl border border-dashed border-white/[0.15] bg-[#161618] p-4'
                    : `flex ${isEditorial ? 'items-center gap-3' : 'gap-gutter-sm'} ${
                        isTerminal
                          ? 'items-center gap-3 border border-[#10B981]/20 bg-[#09130C] p-2.5'
                          : isUtility
                            ? 'items-start px-gutter-md py-3.5'
                            : isNiagara
                              ? 'items-start py-4'
                              : isSpatial
                                ? 'smoked-glass-subcard eink-agenda-card items-center gap-3 rounded-md p-3.5'
                                : isEink
                                  ? 'smoked-glass-subcard eink-agenda-card items-center gap-4 rounded-md px-4 py-3.5'
                                  : isEditorial
                                    ? 'smoked-glass-subcard eink-agenda-card !border-0 rounded-md p-3'
                                    : 'smoked-glass-subcard eink-agenda-card items-start rounded-sm p-gutter-md'
                      }`
              } ${isPast ? 'opacity-55' : ''}`}
            >
              {isNothing ? (
                <>
                  <div className="min-w-0">
                    <span className="block font-mono text-[11px] uppercase tracking-wider text-[#D71921]">
                      {formatDay(event.startIso).split(',')[0]} {formatTime(event.startIso)}
                    </span>
                    <p className="mt-1 font-body text-title-sm text-[#F4F4F0]">{event.title}</p>
                    <span className="mt-1 block font-mono text-[10px] text-[#71717A]">
                      {formatTime(event.startIso)} – {formatEnd(event.startIso, event.durationMinutes)}
                      {event.location ? ` · ${event.location}` : ''}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDelete(event.id)}
                    aria-label={`Delete ${event.title}`}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/[0.10] text-[#71717A] transition-colors hover:text-[#D71921]"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      delete
                    </span>
                  </button>
                </>
              ) : (
                <>
                  <div
                    className={`flex shrink-0 flex-col ${
                      isSwiss
                        ? 'w-14 items-center border border-[#0A0A0A] py-1.5'
                        : isKyoto
                        ? 'w-14 items-center rounded-[6px] border border-[#2F352C] bg-[#141613] py-1.5'
                        : isCyberpunk
                        ? `w-14 items-center border bg-[#09060A] py-1.5 ${
                            idx % 2 === 0 ? 'border-[#FF1E56]/40' : 'border-[#FFAC41]/40'
                          }`
                        : isBotanical
                        ? 'w-14 items-center rounded-[16px] border border-[#DCE2D6] bg-[#FAFBF7] py-1.5'
                        : isSynth
                        ? 'w-14 items-center rounded-sm bg-[#1D1D1B] py-1.5 text-[#F4F3EE]'
                        : isCockpit
                        ? 'w-14 items-center border border-[#232A27] bg-[#0B0E0D] py-1.5'
                        : isTerminal
                        ? 'w-14 items-center border border-[#10B981]/30 bg-[#030604] py-1.5'
                        : isUtility
                          ? 'w-14 border-r border-[#2B3129] pr-3 text-right'
                          : isNiagara
                            ? 'w-12 text-right'
                            : isSpatial
                              ? 'w-14 items-center rounded-lg border border-white/10 bg-white/5 py-1.5'
                              : isEink || isMaterial
                                ? 'w-14 items-end text-right'
                                : isEditorial
                                  ? 'w-14 items-center rounded-md border border-[#382F29] bg-[#161311] py-1.5'
                                  : 'w-14 items-center'
                    }`}
                  >
                    <span
                      className={`font-mono uppercase ${
                        isSwiss
                          ? 'text-[9px] text-[#525252]'
                          : isKyoto
                          ? 'text-[9px] text-[#8B877E]'
                          : isCyberpunk
                          ? 'text-[9px] text-[#9D6B82]'
                          : isBotanical
                          ? 'text-[9px] text-[#6B8F71]'
                          : isSynth
                          ? 'text-[9px] text-[#9A9A92]'
                          : isCockpit
                          ? 'text-[9px] text-[#6B7280]'
                          : isTerminal
                          ? 'text-[9px] text-[#34D399]'
                          : isSpatial
                            ? 'text-[9px] text-[#C4B5FD]'
                            : isEink
                              ? 'text-[10px] tracking-wider text-[#78716C]'
                              : isEditorial
                                ? 'text-[9px] text-[#A89B8E]'
                                : 'text-mono-xs text-dark-on-surface-variant'
                      }`}
                    >
                      {formatDay(event.startIso).split(',')[0]}
                    </span>
                    {isSwiss ? (
                      <>
                        <span className="font-mono text-body-sm font-bold tabular-nums text-[#DC2626]">
                          {cockpit.clock}
                        </span>
                        <span className="font-mono text-[9px] uppercase text-[#525252]">
                          {cockpit.meridiem}
                        </span>
                      </>
                    ) : isKyoto ? (
                      <>
                        <span className="font-mono text-body-sm font-medium tabular-nums text-[#D96B43]">
                          {cockpit.clock}
                        </span>
                        <span className="font-mono text-[9px] uppercase text-[#8B877E]">
                          {cockpit.meridiem}
                        </span>
                      </>
                    ) : isCyberpunk ? (
                      <>
                        <span
                          className={`font-mono text-body-sm font-bold tabular-nums ${
                            idx % 2 === 0 ? 'text-[#FFAC41]' : 'text-[#FF1E56]'
                          }`}
                        >
                          {cockpit.clock}
                        </span>
                        <span className="font-mono text-[9px] uppercase text-[#9D6B82]">
                          {cockpit.meridiem}
                        </span>
                      </>
                    ) : isBotanical ? (
                      <>
                        <span className="font-mono text-body-sm font-semibold tabular-nums text-[#C97A5B]">
                          {cockpit.clock}
                        </span>
                        <span className="font-mono text-[9px] uppercase text-[#6B8F71]">
                          {cockpit.meridiem}
                        </span>
                      </>
                    ) : isSynth ? (
                      <>
                        <span className="font-mono text-body-sm font-bold tabular-nums text-[#FF5500]">
                          {cockpit.clock}
                        </span>
                        <span className="font-mono text-[9px] lowercase text-[#9A9A92]">
                          {cockpit.meridiem.toLowerCase()}
                        </span>
                      </>
                    ) : isCockpit ? (
                      <>
                        <span
                          className={`font-mono text-body-sm font-bold tabular-nums ${
                            idx % 2 === 0 ? 'text-[#F59E0B]' : 'text-[#10B981]'
                          }`}
                        >
                          {cockpit.clock}
                        </span>
                        <span className="font-mono text-[9px] text-[#6B7280]">
                          {cockpit.meridiem}
                        </span>
                      </>
                    ) : isTerminal ? (
                      <>
                        <span className="font-body text-body-sm font-bold tabular-nums text-[#FBBF24]">
                          {formatTime(event.startIso).split(' ')[0]}
                        </span>
                        {formatTime(event.startIso).split(' ')[1] && (
                          <span className="font-mono text-[9px] lowercase text-[#34D399]">
                            {formatTime(event.startIso).split(' ')[1]}
                          </span>
                        )}
                      </>
                    ) : isEink ? (
                      <>
                        <span className="font-body text-[15px] font-semibold leading-tight tabular-nums text-[#1C1917]">
                          {formatTime(event.startIso).split(' ')[0]}
                        </span>
                        {formatTime(event.startIso).split(' ')[1] && (
                          <span className="font-body text-[12px] lowercase leading-tight text-[#57534E]">
                            {formatTime(event.startIso).split(' ')[1]}
                          </span>
                        )}
                      </>
                    ) : isBrutalist ? (
                      <>
                        <span className="font-body text-[13px] font-bold tabular-nums text-[#EC4899]">
                          {formatTime(event.startIso).split(' ')[0]}
                        </span>
                        {formatTime(event.startIso).split(' ')[1] && (
                          <span className="font-mono text-[9px] lowercase text-[#111111]">
                            {formatTime(event.startIso).split(' ')[1]}
                          </span>
                        )}
                      </>
                    ) : isSpatial ? (
                      <>
                        <span className="font-body text-body-sm font-semibold tabular-nums text-[#F472B6]">
                          {formatTime(event.startIso).split(' ')[0]}
                        </span>
                        {formatTime(event.startIso).split(' ')[1] && (
                          <span className="font-mono text-[9px] lowercase text-[#C4B5FD]">
                            {formatTime(event.startIso).split(' ')[1]}
                          </span>
                        )}
                      </>
                    ) : isEditorial ? (
                      <>
                        <span className="font-mono text-body-sm font-semibold tabular-nums text-[#D4A373]">
                          {formatTime(event.startIso).split(' ')[0]}
                        </span>
                        {formatTime(event.startIso).split(' ')[1] && (
                          <span className="font-mono text-[9px] uppercase text-[#A89B8E]">
                            {formatTime(event.startIso).split(' ')[1]}
                          </span>
                        )}
                      </>
                    ) : (
                      <span
                        className={`w-full font-body text-title-sm font-bold tabular-nums ${
                          isUtility
                            ? 'text-right text-[#A3E635]'
                            : isNiagara
                              ? 'text-right text-[#FB923C]'
                              : isMaterial
                                ? 'text-right text-dark-secondary'
                                : 'text-center text-dark-secondary'
                        }`}
                      >
                        {formatTime(event.startIso)}
                      </span>
                    )}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-gutter-xs">
                    <span
                      className={
                        isSwiss
                          ? 'font-body text-body-md font-medium text-[#0A0A0A]'
                          : isKyoto
                          ? 'font-body text-body-md text-[#EAE6DF]'
                          : isBotanical
                          ? 'font-body text-body-md text-[#1E2D24]'
                          : isCyberpunk
                          ? 'font-headline text-body-md font-semibold text-white'
                          : isSynth
                          ? 'font-body text-body-md font-medium text-[#1C1C1A]'
                          : isCockpit
                          ? 'font-body text-body-sm text-[#E5E7EB]'
                          : isTerminal
                            ? 'font-mono text-body-sm text-[#D1FAE5]'
                            : isEditorial
                              ? 'font-body text-body-md text-[#EFE7DE]'
                              : 'font-body text-body-md text-dark-on-surface'
                      }
                    >
                      {event.title}
                    </span>
                    <span
                      className={`font-mono ${
                        isSwiss
                          ? 'text-[10px] uppercase text-[#525252]'
                          : isKyoto
                          ? 'text-mono-xs uppercase text-[#84A96C]'
                          : isBotanical
                          ? 'text-mono-xs text-[#4E6B58]'
                          : isCyberpunk
                          ? `text-[11px] ${idx % 2 === 0 ? 'text-[#FF1E56]' : 'text-[#FFAC41]'}`
                          : isSynth
                          ? 'text-[10px] font-bold text-[#52524D]'
                          : isCockpit
                          ? `text-[10px] ${idx % 2 === 0 ? 'text-[#10B981]' : 'text-[#F59E0B]'}`
                          : isTerminal
                            ? 'text-[10px] text-[#34D399]'
                            : isUtility
                              ? 'text-label-sm uppercase text-[#EAB308]'
                              : isEditorial
                                ? 'text-mono-xs uppercase text-[#A89B8E]'
                                : isMaterial
                                  ? 'text-mono-xs uppercase text-dark-outline'
                                  : 'text-label-sm uppercase text-dark-on-surface-variant'
                      }`}
                    >
                      {isSwiss
                        ? `${formatEditorialDate(event.startIso)} · ${event.durationMinutes} MIN${
                            event.location ? ` · ${event.location}` : ''
                          }`
                        : isKyoto
                        ? `${formatEditorialDate(event.startIso)} · ${event.durationMinutes} MIN${
                            event.location ? ` · ${event.location}` : ''
                          }`
                        : isBotanical
                        ? `${formatEditorialDate(event.startIso)} · ${event.durationMinutes} MIN${
                            event.location ? ` · ${event.location}` : ''
                          }`
                        : isCyberpunk
                        ? `${formatEditorialDate(event.startIso)} // ${event.durationMinutes} MIN`
                        : isSynth
                        ? `${formatSynthDate(event.startIso)} • ${event.durationMinutes} MIN${
                            event.location ? ` • ${event.location}` : ''
                          }`
                        : isCockpit
                        ? `${formatEditorialDate(event.startIso)} // ${event.durationMinutes} MIN`
                        : isTerminal
                          ? `--date=${event.startIso.slice(0, 10)} --dur=${event.durationMinutes}m`
                          : isEditorial
                            ? `${formatEditorialDate(event.startIso)} · ${event.durationMinutes} min${
                                event.location ? ` · ${event.location}` : ''
                              }`
                            : `${formatDay(event.startIso)} · ${event.durationMinutes} min${
                                event.location ? ` · ${event.location}` : ''
                              }`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDelete(event.id)}
                    aria-label={`Delete ${event.title}`}
                    className={
                      isSwiss
                        ? 'mt-0.5 text-[#525252] hover:text-[#DC2626]'
                        : isKyoto
                        ? 'mt-0.5 text-[#6E736B] transition-colors hover:text-[#D96B43]'
                        : isBotanical
                        ? 'mt-0.5 text-[#7D9183] hover:text-[#B91C1C]'
                        : isCyberpunk
                        ? 'mt-0.5 text-[#9D6B82] hover:text-[#FF1E56]'
                        : isCockpit
                        ? 'mt-0.5 text-[#6B7280] transition-colors hover:text-[#EF4444]'
                        : isSynth
                        ? 'mt-0.5 text-[#8C8980] hover:text-[#DC2626]'
                        : isEditorial
                          ? 'p-1 text-[#8A7D70] hover:text-[#EFE7DE]'
                          : 'mt-0.5 text-dark-on-surface-variant hover:text-dark-error'
                    }
                  >
                    <span
                      className={`material-symbols-outlined ${isEditorial ? 'text-[18px]' : 'text-title-sm'}`}
                      aria-hidden="true"
                    >
                      delete
                    </span>
                  </button>
                </>
              )}
            </div>
          );
        })}
      </div>
    </CardShell>
  );
}
