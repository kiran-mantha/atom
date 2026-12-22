import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { AgendaEvent } from './types';

/** Default minutes before an event starts to fire the reminder. */
export const REMINDER_LEAD_MINUTES = 5;
/** Ignore events further out than this (keeps the alarm queue small). */
const LOOKAHEAD_MS = 30 * 24 * 60 * 60 * 1000;
const CHANNEL_ID = 'agenda';

function reminderTime(startsAt: number): string {
  return new Date(startsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/**
 * Mirrors the agenda into Android local notifications: one reminder per
 * upcoming event `leadMinutes` before it starts. Safe to call after any agenda
 * or settings change - it cancels every pending reminder and re-schedules from
 * scratch, so deleted, moved, or imported events can never leave a stale alarm.
 *
 * No-op on the web build.
 */
export async function syncAgendaReminders(
  events: AgendaEvent[],
  leadMinutes = REMINDER_LEAD_MINUTES
): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;

  await LocalNotifications.cancelAll().catch(() => {});

  const safeMinutes = Math.max(0, Math.round(leadMinutes));
  const leadMs = safeMinutes * 60 * 1000;
  const now = Date.now();
  const upcoming = events
    .map((event) => ({ event, startsAt: new Date(event.startIso).getTime() }))
    .filter(({ startsAt }) => {
      const delta = startsAt - now;
      return Number.isFinite(startsAt) && delta > leadMs && delta < LOOKAHEAD_MS;
    })
    .sort((a, b) => a.startsAt - b.startsAt)
    .slice(0, 40);

  // Nothing to remind about: don't beg for the notification permission yet.
  if (upcoming.length === 0) return;

  const permission = await LocalNotifications.checkPermissions();
  if (permission.display !== 'granted') {
    const asked = await LocalNotifications.requestPermissions();
    if (asked.display !== 'granted') return;
  }

  await LocalNotifications.createChannel({
    id: CHANNEL_ID,
    name: 'Agenda reminders',
    description: safeMinutes === 0 ? 'Reminder when an event starts' : `Reminder ${safeMinutes} minutes before an event starts`,
    importance: 3,
    visibility: 1,
    vibration: true
  }).catch(() => {});

  // Only use exact alarms when the user already allowed them; requesting that
  // permission throws them into system settings, so never do it unprompted.
  const exact = await LocalNotifications.checkExactNotificationSetting()
    .then((status) => status.exact_alarm === 'granted')
    .catch(() => false);

  await LocalNotifications.schedule({
    notifications: upcoming.map(({ event, startsAt }) => ({
      id: reminderId(event.id),
      title: event.title,
      body: safeMinutes === 0 ? `Starts now · ${reminderTime(startsAt)}` : `Starts in ${safeMinutes} minute${safeMinutes === 1 ? '' : 's'} · ${reminderTime(startsAt)}`,
      channelId: CHANNEL_ID,
      smallIcon: 'ic_stat_atom',
      schedule: {
        at: new Date(startsAt - leadMs),
        allowWhileIdle: true,
        ...(exact ? {} : { isExactNotification: false })
      },
      extra: { agenda: true, eventId: event.id },
      autoCancel: true
    }))
  });
}

/** Returns true when Android's exact-alarm ("Alarms & reminders") permission is granted. */
export async function isExactAlarmGranted(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return true;
  return LocalNotifications.checkExactNotificationSetting()
    .then((status) => status.exact_alarm === 'granted')
    .catch(() => false);
}

/** Opens Android's "Alarms & reminders" setting screen and returns the updated grant state. */
export async function openExactAlarmSettings(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return true;
  return LocalNotifications.changeExactNotificationSetting()
    .then((status) => status.exact_alarm === 'granted')
    .catch(() => false);
}

/** Stable 31-bit id per event, so re-scheduling replaces instead of stacking. */
function reminderId(eventId: string): number {
  let hash = 0;
  for (let i = 0; i < eventId.length; i += 1) {
    hash = (hash * 31 + eventId.charCodeAt(i)) | 0;
  }
  return (Math.abs(hash) % 1_000_000_000) + 1;
}
