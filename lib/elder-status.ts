/**
 * The one-line "is my parent OK?" answer on the caregiver's home screen. Pure, so it can be tested.
 *
 * Order of importance: an SOS nobody has answered, then an SOS someone is handling, then medicines
 * missed today, then all clear. A screen that could not load its data must never call this: "could
 * not check" is a different answer from "all clear".
 */
export interface StatusSos {
  id: string;
  status: string; // triggered | acknowledged | resolved
  createdAt: string | Date;
}
export interface StatusReminder {
  status: string; // pending | taken | missed | snoozed
  scheduledAt: string | Date;
}

export type ElderStatus =
  | { level: 'alert'; kind: 'sos_open'; sos: StatusSos }
  | { level: 'watch'; kind: 'sos_handled'; sos: StatusSos }
  | { level: 'watch'; kind: 'medicines_missed'; missed: number }
  | { level: 'ok'; kind: 'all_clear' };

const SOS_WINDOW_MS = 24 * 60 * 60 * 1000;
/** A dose still not marked an hour after its time counts as missed for the family's view. */
const OVERDUE_MS = 60 * 60 * 1000;

export function countMissed(reminders: StatusReminder[], now: number): number {
  return reminders.filter(
    (r) => r.status === 'missed' || ((r.status === 'pending' || r.status === 'snoozed') && now - new Date(r.scheduledAt).getTime() > OVERDUE_MS),
  ).length;
}

export function elderStatus(recentSos: StatusSos[], todayReminders: StatusReminder[], now: number = Date.now()): ElderStatus {
  const open = recentSos.filter((s) => s.status !== 'resolved' && now - new Date(s.createdAt).getTime() < SOS_WINDOW_MS);
  const unanswered = open.find((s) => s.status !== 'acknowledged');
  if (unanswered) return { level: 'alert', kind: 'sos_open', sos: unanswered };
  if (open[0]) return { level: 'watch', kind: 'sos_handled', sos: open[0] };
  const missed = countMissed(todayReminders, now);
  if (missed > 0) return { level: 'watch', kind: 'medicines_missed', missed };
  return { level: 'ok', kind: 'all_clear' };
}
