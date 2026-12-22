import { useEffect, useMemo, useState } from 'react';
import type { Note } from '../../lib/types';
import { CardShell } from './CardShell';

function localIsoOffset(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function toLocalYmd(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatStamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

function formatStamp12(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date
    .toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
    .toUpperCase();
}

const disabledClass = 'cursor-not-allowed opacity-30';

function withDisabledClass(className: string, disabled: boolean): string {
  return disabled ? `${className} ${disabledClass}` : className;
}

interface LogsCardViewProps {
  logs: Note[];
  onAdd: (text: string, dateYmd?: string) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export function LogsCardView({ logs, onAdd, onDelete, onClose }: LogsCardViewProps) {
  const todayIso = localIsoOffset(0);
  const yesterdayIso = localIsoOffset(-1);

  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calMonth, setCalMonth] = useState<{ year: number; month: number }>(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [draft, setDraft] = useState('');

  const countByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of logs) {
      const ymd = toLocalYmd(entry.createdAt);
      if (ymd) map.set(ymd, (map.get(ymd) ?? 0) + 1);
    }
    return map;
  }, [logs]);

  useEffect(() => {
    if (selectedDate !== todayIso && !((countByDate.get(selectedDate) ?? 0) > 0)) {
      setSelectedDate(todayIso);
    }
  }, [selectedDate, todayIso, countByDate]);

  const visibleLogs = useMemo(
    () => logs.filter((entry) => toLocalYmd(entry.createdAt) === selectedDate).reverse(),
    [logs, selectedDate]
  );

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(calMonth.year, calMonth.month, 1).getDay();
    const daysInMonth = new Date(calMonth.year, calMonth.month + 1, 0).getDate();
    const cells: Array<number | null> = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [calMonth]);

  const monthLabel = new Date(calMonth.year, calMonth.month, 1).toLocaleString(undefined, {
    month: 'short',
    year: 'numeric'
  });

  const now = new Date();
  const isCurrentMonth =
    calMonth.year === now.getFullYear() && calMonth.month === now.getMonth();

  const isUtility =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'utility';
  const isNiagara =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'niagara';
  const isSpatial =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'spatial';
  const isMaterial =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'material';
  const isTerminal =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'terminal';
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

  const shiftMonth = (delta: number) => {
    setCalMonth(({ year, month }) => {
      const next = new Date(year, month + delta, 1);
      const current = new Date();
      if (
        next.getFullYear() > current.getFullYear() ||
        (next.getFullYear() === current.getFullYear() && next.getMonth() > current.getMonth())
      ) {
        return { year: current.getFullYear(), month: current.getMonth() };
      }
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  const openCalendar = () => {
    setCalendarOpen((prev) => {
      if (!prev) {
        const [y, m] = selectedDate.split('-').map(Number);
        if (y && m) setCalMonth({ year: y, month: m - 1 });
      }
      return !prev;
    });
  };

  const submit = () => {
    const value = draft.trim();
    if (!value) return;
    onAdd(value, selectedDate === todayIso ? undefined : selectedDate);
    setDraft('');
  };

  return (
    <CardShell
      icon="history"
      tone="secondary"
      subtitle={
        isTerminal
          ? `${visibleLogs.length}_${selectedDate === todayIso ? 'TODAY' : selectedDate === yesterdayIso ? 'YESTERDAY' : selectedDate}`
          : isKyoto
          ? `${visibleLogs.length} ${visibleLogs.length === 1 ? 'entry' : 'entries'} · ${
              selectedDate === todayIso ? 'today' : selectedDate === yesterdayIso ? 'yesterday' : selectedDate
            }`
          : `${visibleLogs.length} Entr${visibleLogs.length === 1 ? 'y' : 'ies'} · ${selectedDate === todayIso ? 'Today' : selectedDate === yesterdayIso ? 'Yesterday' : selectedDate}`
      }
      title={isCockpit ? 'Flight Logs' : isCyberpunk ? 'Event Logs' : isSwiss ? 'Daily Logs' : 'Logs'}
      kyotoCard={isKyoto}
      minimalEditorial={isEditorial}
      minimalCockpit={isCockpit}
      minimalBotanical={isBotanical}
      swissFlush={isSwiss}
      swissEyebrow="02 / LOGS"
      swissStatLabel={
        selectedDate === todayIso
          ? 'TODAY'
          : selectedDate === yesterdayIso
            ? 'YESTERDAY'
            : selectedDate
      }
      swissStatValue={String(visibleLogs.length).padStart(2, '0')}
      synthBadge={
        isSynth ? (
          <div className="shrink-0 rounded-sm border border-[#44443E] bg-[#2C2C28] px-3 py-1 font-mono text-headline-md text-[#FF5500]">
            {String(visibleLogs.length).padStart(2, '0')}
          </div>
        ) : undefined
      }
      headerRight={
        isCyberpunk ? (
          <span className="shrink-0 border border-[#FF1E56]/50 bg-[#FF1E56]/20 px-2 py-0.5 font-mono text-[11px] text-[#FF1E56]">
            {String(visibleLogs.length).padStart(2, '0')}{' '}
            {selectedDate === todayIso
              ? 'TODAY'
              : selectedDate === yesterdayIso
                ? 'YESTERDAY'
                : selectedDate}
          </span>
        ) : isSpatial ? (
          <button
            type="button"
            onClick={openCalendar}
            aria-label="Choose log date"
            aria-expanded={calendarOpen}
            className="rounded-full border border-[#F472B6]/40 bg-[#F472B6]/20 px-2.5 py-1 font-mono text-label-sm text-[#FBCFE8] transition-colors hover:bg-[#F472B6]/30"
          >
            {selectedDate}
          </button>
        ) : isCockpit ? (
          <span className="font-mono text-[10px] uppercase text-[#F59E0B]">
            {visibleLogs.length} {visibleLogs.length === 1 ? 'ENTRY' : 'ENTRIES'} //{' '}
            {selectedDate === todayIso
              ? 'TODAY'
              : selectedDate === yesterdayIso
                ? 'YESTERDAY'
                : selectedDate}
          </span>
        ) : isEditorial ? (
          <span className="font-mono text-mono-xs uppercase text-[#D4A373]">
            {visibleLogs.length} Entr{visibleLogs.length === 1 ? 'y' : 'ies'} ·{' '}
            {selectedDate === todayIso
              ? 'Today'
              : selectedDate === yesterdayIso
                ? 'Yesterday'
                : selectedDate}
          </span>
        ) : undefined
      }
      onClose={onClose}
    >
      {/* Date selector pills + customized calendar toggle */}
      <div
        className={`flex items-center justify-between ${
          isSwiss
            ? 'border-b border-[#0A0A0A] px-gutter-md py-2'
            : `${isCockpit || isSynth || isCyberpunk || isKyoto ? 'gap-2' : 'gap-gutter-xs'} ${
                isCyberpunk ? 'font-mono text-[11px]' : ''
              } ${
                isUtility ? '-mx-gutter-md -mt-gutter-md border-b border-[#2B3129] bg-[#141713] px-gutter-md py-2.5' : ''
              }`
        }`}
      >
        <div
          className={`flex items-center ${
            isSwiss || isKyoto ? 'gap-3' : isCockpit || isSynth || isCyberpunk ? 'gap-2' : 'gap-gutter-xs'
          }`}
        >
          {[
            { label: 'Today', ymd: todayIso },
            { label: 'Yesterday', ymd: yesterdayIso }
          ].map((item) => {
            const active = selectedDate === item.ymd;
            const isDisabled =
              item.ymd !== todayIso && !((countByDate.get(item.ymd) ?? 0) > 0);
            return (
              <button
                key={item.ymd}
                type="button"
                disabled={isDisabled}
                onClick={() => {
                  setSelectedDate(item.ymd);
                  setCalendarOpen(false);
                }}
                className={withDisabledClass(
                  isSwiss
                    ? `border px-2.5 py-1 font-mono text-[10px] uppercase transition-colors ${
                        active
                          ? 'border-[#DC2626] bg-[#DC2626] text-white'
                          : 'border-[#0A0A0A] bg-white text-[#0A0A0A]'
                      }`
                    : isBotanical
                    ? `rounded-full px-3 py-1 font-mono text-[11px] transition-colors ${
                        active
                          ? 'bg-[#2F4F3E] text-[#F3F4EE]'
                          : 'bg-[#EDF1E9] text-[#4E6B58] hover:bg-[#E3EAE0]'
                      }`
                    : isKyoto
                    ? `rounded-[6px] px-3 py-1 font-mono text-[11px] transition-colors ${
                        active
                          ? 'border border-transparent bg-[#84A96C] font-medium text-[#141613]'
                          : 'border border-[#2F352C] bg-[#212520] text-[#B9B4AA] hover:text-[#EAE6DF]'
                      }`
                    : isSynth
                    ? `rounded-sm px-3 py-1 font-mono text-[11px] uppercase transition-colors ${
                        active
                          ? 'te-key-orange bg-[#FF5500] font-bold text-white'
                          : 'te-key border border-[#C5C1B8] bg-[#F5F4F0] text-[#4A4A45]'
                      }`
                    : isCyberpunk
                    ? `px-2.5 py-1 font-mono text-[11px] uppercase transition-colors ${
                        active
                          ? 'bg-[#FF1E56] text-white'
                          : 'border border-[#FF1E56]/40 text-[#FFAC41] hover:border-[#FF1E56]'
                      }`
                    : isCockpit
                    ? `px-2.5 py-1 font-mono text-[10px] uppercase transition-colors ${
                        active
                          ? 'bg-[#F59E0B] font-bold text-[#0B0E0D]'
                          : 'border border-[#232A27] bg-[#161D1A] text-[#9CA3AF] hover:text-white'
                      }`
                    : isUtility
                    ? `px-3 py-1 font-mono text-label-sm border transition-colors ${
                        active
                          ? 'bg-[#252D20] border-[#84CC16] text-[#A3E635]'
                          : 'bg-[#1B1F1A] border-[#333A31] text-[#94A390]'
                      }`
                    : isNiagara
                      ? `rounded-full px-3.5 py-1 font-mono text-[11px] border transition-colors ${
                          active
                            ? 'bg-[#25160B] border-[#FB923C]/50 text-[#FB923C]'
                            : 'bg-[#0E1318] border-white/10 text-[#94A3B8]'
                        }`
                      : isTerminal
                        ? `border px-2.5 py-1 font-mono text-[11px] uppercase transition-colors ${
                            active
                              ? 'border-[#34D399] bg-[#34D399] font-bold text-[#042F21]'
                              : 'border-[#10B981]/35 bg-[#030604] text-[#34D399] hover:border-[#34D399]'
                          }`
                        : isSpatial
                        ? `rounded-full px-3 py-1 font-mono text-mono-xs border transition-colors ${
                            active
                              ? 'bg-[#C084FC]/25 border-[#C084FC]/50 text-[#E9D5FF]'
                              : 'bg-white/5 border-white/10 text-[#C4B5FD]'
                          }`
                        : isMaterial
                          ? `rounded-full px-3 py-1 font-label text-label-sm border transition-colors ${
                              active
                                ? 'bg-[#4F378B]/50 border-[#D0BCFF]/50 text-[#EADDFF]'
                                : 'bg-[#2B2930] border-white/10 text-[#CAC4D0]'
                            }`
                          : isEditorial
                            ? `rounded-full px-3 py-1 font-mono text-mono-xs transition-colors ${
                                active
                                  ? 'bg-[#D4A373] text-[#161311]'
                                  : 'bg-[#26201C] text-[#A89B8E]'
                              }`
                            : `rounded-full px-3 py-1 font-label text-label-sm transition-colors ${
                          active
                            ? 'bg-dark-secondary/25 text-dark-secondary border border-dark-secondary/40'
                            : 'bg-dark-surface-container-low text-dark-on-surface-variant border border-dark-outline-variant/50'
                        }`,
                  isDisabled
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {!isSpatial && (
          <button
            type="button"
            onClick={openCalendar}
            aria-label="Choose log date"
            aria-expanded={calendarOpen}
            className={
              isSwiss
                ? 'ml-auto font-mono text-[10px] text-[#525252] transition-colors hover:text-[#0A0A0A]'
                : isBotanical
                ? 'ml-auto font-mono text-[11px] text-[#6B8F71] transition-colors hover:text-[#2F4F3E]'
                : isSynth
                ? 'ml-auto font-mono text-[11px] text-[#52524D] transition-colors hover:text-[#1C1C1A]'
                : isCyberpunk
                ? 'ml-auto font-mono text-[11px] text-[#FFAC41] transition-colors hover:text-white'
                : isCockpit
                ? 'ml-auto font-mono text-[10px] text-[#10B981] transition-colors hover:text-[#34D399]'
                : isTerminal
                ? 'font-mono text-[11px] text-[#FBBF24]'
                : isKyoto
                ? 'ml-auto font-mono text-[11px] text-[#84A96C] transition-colors hover:text-[#EAE6DF]'
                : isUtility
                  ? `flex items-center gap-1.5 border px-2.5 py-1 font-mono text-mono-xs transition-colors ${
                      calendarOpen
                        ? 'bg-[#252D20] border-[#84CC16] text-[#A3E635]'
                        : 'bg-[#1B1F1A] border-[#333A31] text-[#A3B19B]'
                    }`
                  : isEditorial
                    ? 'font-mono text-mono-xs text-[#A89B8E] transition-colors hover:text-[#EFE7DE]'
                    : `flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-mono-xs transition-colors ${
                        calendarOpen
                          ? 'bg-dark-primary-container/25 text-dark-primary border border-dark-primary/40'
                          : 'bg-dark-surface-container-low text-dark-on-surface-variant border border-dark-outline-variant/50'
                      }`
            }
          >
            {!isTerminal && !isEditorial && !isCockpit && !isSynth && !isBotanical && !isCyberpunk && !isSwiss && !isKyoto && (
              <span
                className={`material-symbols-outlined text-[15px] ${isUtility ? 'text-[#84CC16]' : ''}`}
                aria-hidden="true"
              >
                calendar_month
              </span>
            )}
            <span>{selectedDate}</span>
          </button>
        )}
      </div>

      {/* Customized Calendar Popover */}
      {calendarOpen && (
        <div
          className={
            isSwiss
              ? 'mx-gutter-md my-gutter-sm flex flex-col gap-gutter-xs border border-[#0A0A0A] bg-white p-gutter-sm'
              : isKyoto
              ? 'flex flex-col gap-gutter-xs rounded-[6px] border border-[#2F352C] bg-[#212520] p-gutter-sm'
              : 'smoked-glass-subcard rounded-md p-gutter-sm flex flex-col gap-gutter-xs'
          }
        >
          <div className="flex items-center justify-between px-1">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
              className={
                isSwiss
                  ? 'flex h-7 w-7 items-center justify-center rounded-none text-[#0A0A0A] hover:bg-[#F5F5F5]'
                  : 'flex h-7 w-7 items-center justify-center rounded-sm text-dark-on-surface-variant hover:bg-dark-surface-container-high'
              }
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_left</span>
            </button>
            <span
              className={
                isSwiss
                  ? 'font-mono text-[10px] uppercase text-[#0A0A0A]'
                  : 'font-title text-title-sm text-dark-on-surface'
              }
            >
              {monthLabel}
            </span>
            <button
              type="button"
              disabled={isCurrentMonth}
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
              className={
                isSwiss
                  ? 'flex h-7 w-7 items-center justify-center rounded-none text-[#0A0A0A] hover:bg-[#F5F5F5] disabled:cursor-not-allowed disabled:opacity-30'
                  : 'flex h-7 w-7 items-center justify-center rounded-sm text-dark-on-surface-variant hover:bg-dark-surface-container-high disabled:cursor-not-allowed disabled:opacity-30'
              }
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_right</span>
            </button>
          </div>

          <div
            className={`grid grid-cols-7 text-center font-mono text-mono-xs ${
              isSwiss ? 'text-[#525252]' : 'text-dark-on-surface-variant'
            }`}
          >
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
              <span key={i} className="py-1">{d}</span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((day, idx) => {
              if (day === null) return <span key={`empty-${idx}`} />;
              const ymd = `${calMonth.year}-${String(calMonth.month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const isSelected = ymd === selectedDate;
              const isToday = ymd === todayIso;
              const hasLogs = (countByDate.get(ymd) ?? 0) > 0;
              const isFuture = ymd > todayIso;
              const isDisabled = isFuture || (ymd !== todayIso && !hasLogs);
              return (
                <button
                  key={ymd}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => {
                    setSelectedDate(ymd);
                    setCalendarOpen(false);
                  }}
                  className={withDisabledClass(`relative flex h-8 flex-col items-center justify-center font-mono text-mono-xs transition-colors ${
                    isSwiss
                      ? isSelected
                        ? 'bg-[#DC2626] font-semibold text-white'
                        : isToday
                          ? 'border border-[#0A0A0A] text-[#0A0A0A]'
                          : 'rounded-none text-[#0A0A0A] hover:bg-[#F5F5F5]'
                      : isKyoto
                        ? isSelected
                          ? 'rounded-[6px] bg-[#84A96C] font-semibold text-[#141613]'
                          : isToday
                            ? 'rounded-[6px] border border-[#84A96C] text-[#84A96C]'
                            : 'rounded-[6px] text-[#EAE6DF] hover:bg-[#2C322A]'
                        : isSelected
                        ? 'rounded-sm bg-dark-secondary text-dark-on-secondary font-semibold'
                        : isToday
                          ? 'rounded-sm border border-dark-primary/60 text-dark-primary'
                          : 'rounded-sm text-dark-on-surface hover:bg-dark-surface-container-high'
                  }`, isDisabled)}
                >
                  <span>{day}</span>
                  {hasLogs && (
                    <span
                      className={`h-1 w-1 rounded-full ${
                        isSwiss
                          ? isSelected
                            ? 'bg-white'
                            : 'bg-[#DC2626]'
                          : isKyoto
                            ? isSelected
                              ? 'bg-[#141613]'
                              : 'bg-[#84A96C]'
                            : isSelected
                              ? 'bg-dark-on-secondary'
                              : 'bg-dark-secondary'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Direct log input (defaults to Today) */}
      <form
        className={
          isSwiss
            ? 'flex items-center border-b border-[#0A0A0A]'
            : `flex items-center ${isCockpit || isCyberpunk ? 'gap-gutter-xs' : 'gap-gutter-sm'} ${
                isTerminal
                  ? 'border border-[#10B981]/35 bg-[#030604] px-2.5 py-1.5'
                  : isUtility
                    ? '-mx-gutter-md -mt-gutter-sm border-b border-[#2B3129] bg-[#141713] p-gutter-md'
                    : isNiagara
                      ? 'flex-row-reverse'
                      : ''
              }`
        }
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        {isTerminal && (
          <span className="font-mono text-body-sm text-[#34D399]" aria-hidden="true">
            &gt;
          </span>
        )}
        <input
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={
            isSwiss
              ? `Add log for ${selectedDate === todayIso ? 'today' : selectedDate}...`
              : isKyoto
              ? `Add log for ${selectedDate === todayIso ? 'today' : selectedDate}...`
              : isBotanical
              ? 'Add a mindful log...'
              : isCyberpunk
              ? 'APPEND_LOG...'
              : isSynth
              ? 'REC LOG ENTRY...'
              : isCockpit
              ? 'LOG TELEMETRY...'
              : isTerminal
                ? 'log --append ...'
                : `Add log for ${selectedDate === todayIso ? 'today' : selectedDate}…`
          }
          maxLength={300}
          className={
            isSwiss
              ? 'min-w-0 flex-1 rounded-none border-0 bg-white px-gutter-md py-3 font-body text-body-sm text-[#0A0A0A] placeholder:text-[#737373] focus:outline-none'
              : isKyoto
              ? 'flex-1 rounded-[6px] border border-[#2F352C] bg-[#141613] px-3 py-2 text-body-sm text-[#EAE6DF] placeholder:text-[#6E736B] focus:border-[#84A96C] focus:outline-none'
              : isBotanical
              ? 'flex-1 rounded-full border border-[#D4DDD0] bg-[#F3F4EE] px-4 py-2.5 font-body text-body-sm text-[#1E2D24] placeholder:text-[#7D9183] focus:border-[#2F4F3E] focus:outline-none'
              : isCyberpunk
              ? 'flex-1 border border-[#FF1E56]/40 bg-[#09060A] px-3 py-2 font-mono text-body-sm text-white placeholder:text-[#7F3D57] focus:border-[#FFAC41] focus:outline-none'
              : isSynth
              ? 'flex-1 rounded-sm border border-[#C5C1B8] bg-[#F5F4F0] px-3 py-2.5 font-mono text-body-sm text-[#1C1C1A] placeholder:text-[#787670] focus:border-[#FF5500] focus:outline-none'
              : isCockpit
              ? 'flex-1 rounded-none border border-[#232A27] bg-[#0B0E0D] px-3 py-2 font-mono text-body-sm text-white placeholder:text-[#4B5563] focus:border-[#F59E0B] focus:outline-none'
              : isTerminal
                ? 'flex-1 border-0 bg-transparent p-0 font-mono text-body-sm text-[#A7F3D0] placeholder:text-[#065F46] focus:outline-none'
                : isUtility
                  ? 'flex-1 rounded-none border border-[#384036] bg-[#0D0F0C] px-3 py-2 text-body-sm text-white placeholder:text-[#6B7266] focus:border-[#84CC16] focus:outline-none'
                  : isEditorial
                    ? 'recessed-glass-input flex-1 rounded-md px-gutter-md py-gutter-sm text-body-sm text-dark-on-surface focus:border-[#D4A373] focus:outline-none'
                    : 'recessed-glass-input flex-1 rounded-sm px-gutter-md py-gutter-sm text-body-sm text-dark-on-surface focus:border-dark-primary focus:outline-none'
          }
        />
        <button
          type="submit"
          aria-label="Add log entry"
          disabled={!draft.trim()}
          className={
            isSwiss
              ? 'flex shrink-0 items-center justify-center self-stretch bg-[#0A0A0A] px-5 font-mono text-label-sm font-medium uppercase text-white transition-colors hover:bg-[#171717] disabled:cursor-not-allowed disabled:opacity-40'
              : isKyoto
              ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-[6px] bg-[#D96B43] text-[#141613] transition-colors hover:bg-[#C45E38] disabled:opacity-40'
              : isBotanical
              ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#C97A5B] text-white transition-colors hover:bg-[#B86A4C] disabled:opacity-40'
              : isCyberpunk
              ? 'flex h-10 w-10 shrink-0 items-center justify-center bg-[#FFAC41] text-[#09060A] transition-colors hover:bg-[#FFC46B] disabled:opacity-40'
              : isSynth
              ? 'te-key-orange flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FF5500] text-white transition-colors hover:bg-[#E64D00] disabled:opacity-40'
              : isCockpit
              ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#F59E0B] text-[#0B0E0D] transition-colors hover:bg-[#D98E0A] disabled:opacity-40'
              : isTerminal
                ? 'shrink-0 font-mono text-[11px] font-bold text-[#34D399] disabled:opacity-40'
                : isUtility
                  ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-none border border-[#84CC16] bg-[#252D20] font-mono text-[18px] font-bold text-[#A3E635] disabled:opacity-40'
                  : isEditorial
                    ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#D4A373] text-[#161311] transition-colors hover:bg-[#E0B184] disabled:opacity-40'
                    : 'flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-dark-secondary/25 text-dark-secondary transition-colors hover:bg-dark-secondary/40 disabled:opacity-40'
          }
        >
          {isTerminal ? (
            '[ENTER]'
          ) : isSwiss ? (
            'ADD'
          ) : (
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              add
            </span>
          )}
        </button>
      </form>

      <div
        className={`no-scrollbar flex flex-1 min-h-0 flex-col overflow-y-auto ${
          isSwiss
            ? 'divide-y divide-[#0A0A0A]'
            : isUtility
            ? '-mx-gutter-md divide-y divide-[#252A23]'
            : isCockpit
              ? 'gap-gutter-xs'
              : 'gap-gutter-sm'
        }`}
      >
        {visibleLogs.length === 0 && (
          <p
            className={
              isSwiss
                ? 'py-gutter-lg text-center font-body text-body-sm text-[#525252]'
                : isSynth
                ? 'py-gutter-lg text-center font-mono text-[11px] uppercase text-[#787670]'
                : isCyberpunk
                ? 'py-gutter-lg text-center font-mono text-[11px] uppercase text-[#9D6B82]'
                : 'py-gutter-lg text-center font-body text-body-sm text-dark-on-surface-variant'
            }
          >
            No log entries for {selectedDate === todayIso ? 'today' : selectedDate}.
          </p>
        )}
        {visibleLogs.map((entry, idx) => (
          <div
            key={entry.id}
            className={`flex items-start ${
              isSwiss || isKyoto ? 'gap-3' : isEditorial || isBotanical ? 'gap-3' : 'gap-gutter-sm'
            } ${
              isBotanical
                ? 'rounded-[16px] bg-[#F3F4EE] p-3.5'
                : isSwiss
                ? 'px-gutter-md py-4'
                : isKyoto
                ? 'rounded-[6px] border border-[#2F352C] bg-[#212520] p-3'
                : isSynth
                ? 'te-key rounded-sm border border-[#C5C1B8] bg-[#F5F4F0] p-3'
                : isCyberpunk
                ? `border-l-4 bg-[#1A0D18] p-3 ${
                    idx % 2 === 0 ? 'border-[#FF1E56]' : 'border-[#FFAC41]'
                  }`
                : isCockpit
                ? `border-l-2 bg-[#161D1A] p-3 ${
                    idx % 2 === 0 ? 'border-[#F59E0B]' : 'border-[#10B981]'
                  }`
                : isTerminal
                  ? 'border border-[#10B981]/20 bg-[#09130C] p-2.5'
                  : isUtility
                    ? 'px-gutter-md py-3.5'
                    : isEditorial
                      ? 'smoked-glass-subcard !border-0 rounded-md p-3'
                      : 'smoked-glass-subcard rounded-sm p-gutter-md'
            }`}
          >
            {!isTerminal && !isCockpit && !isSynth && !isCyberpunk && !isSwiss && (
              <span
                className={`material-symbols-outlined mt-0.5 ${
                  isBotanical || isKyoto ? 'text-[18px]' : 'text-title-sm'
                } ${
                  isBotanical
                    ? 'text-[#C97A5B]'
                    : isKyoto
                    ? 'text-[#D96B43]'
                    : isUtility
                    ? 'text-[#84CC16]'
                    : isNiagara
                      ? 'text-[#FB923C]'
                      : isEditorial
                        ? 'text-[#D4A373]'
                        : 'text-dark-secondary'
                }`}
                aria-hidden="true"
              >
                history
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p
                className={
                  isSwiss
                    ? 'font-body text-body-md font-medium text-[#0A0A0A]'
                    : isKyoto
                    ? 'font-body text-body-md text-[#EAE6DF]'
                    : isBotanical
                    ? 'font-body text-body-md text-[#1E2D24]'
                    : isSynth
                    ? 'font-body text-body-md font-medium text-[#1C1C1A]'
                    : isCyberpunk
                    ? 'font-headline text-body-md font-semibold text-white'
                    : isCockpit
                    ? 'font-body text-body-sm text-[#E5E7EB]'
                    : isTerminal
                      ? 'font-mono text-body-sm text-[#D1FAE5]'
                      : isEditorial
                        ? 'font-body text-body-md text-[#EFE7DE]'
                        : 'font-body text-body-sm text-dark-on-surface'
                }
              >
                {entry.text}
              </p>
              <span
                className={
                  isSwiss
                    ? `font-mono text-[10px] uppercase ${
                        idx === 0 ? 'text-[#DC2626]' : 'text-[#525252]'
                      }`
                    : isKyoto
                    ? 'font-mono text-mono-xs text-[#84A96C]'
                    : isBotanical
                    ? 'font-mono text-mono-xs text-[#4E6B58]'
                    : isSynth
                    ? `font-mono text-[10px] font-bold uppercase ${
                        idx % 2 === 0 ? 'text-[#FF5500]' : 'text-[#1C1C1A]'
                      }`
                    : isCyberpunk
                    ? `font-mono text-[11px] ${idx % 2 === 0 ? 'text-[#FFAC41]' : 'text-[#FF1E56]'}`
                    : isCockpit
                    ? `font-mono text-[10px] ${
                        idx % 2 === 0 ? 'text-[#F59E0B]' : 'text-[#10B981]'
                      }`
                    : isTerminal
                      ? `font-mono text-[10px] ${idx === 0 ? 'text-[#FBBF24]' : 'text-[#34D399]'}`
                      : `font-mono text-mono-xs uppercase ${
                          isUtility
                            ? 'text-[#EAB308]'
                            : isEditorial
                              ? 'text-[#A89B8E]'
                              : 'text-dark-on-surface-variant'
                        }`
                }
              >
                {isSwiss
                  ? `${formatStamp12(entry.createdAt)} · LOG`
                  : isKyoto
                  ? formatStamp12(entry.createdAt)
                  : isSynth
                  ? `${formatStamp(entry.createdAt)} • CH-02`
                  : isCyberpunk
                  ? `${formatStamp12(entry.createdAt)} // LOG_OK`
                  : isCockpit
                  ? `${formatStamp(entry.createdAt)} // NOMINAL`
                  : isTerminal
                    ? `[${formatStamp(entry.createdAt)}] ${idx === 0 ? 'INFO' : 'OK'}`
                    : formatStamp(entry.createdAt)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onDelete(entry.id)}
              aria-label={`Delete ${entry.text}`}
              className={
                isSwiss
                  ? 'flex h-7 w-7 items-center justify-center text-[#525252] transition-colors hover:text-[#DC2626]'
                  : isKyoto
                  ? 'mt-0.5 text-[#6E736B] transition-colors hover:text-[#D96B43]'
                  : isBotanical
                  ? 'mt-0.5 text-[#7D9183] hover:text-[#B91C1C]'
                  : isSynth
                  ? 'mt-0.5 text-[#8C8980] hover:text-[#DC2626]'
                  : isCyberpunk
                  ? 'mt-0.5 text-[#9D6B82] hover:text-[#FF1E56]'
                  : isCockpit
                  ? 'mt-0.5 text-[#6B7280] transition-colors hover:text-[#EF4444]'
                  : 'mt-0.5 text-dark-on-surface-variant hover:text-dark-error'
              }
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                delete
              </span>
            </button>
          </div>
        ))}
      </div>
    </CardShell>
  );
}
