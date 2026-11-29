'use client';

import { useEffect, useRef, useState } from 'react';
import { speak } from '@/lib/speech';
import { playMedicineBeep } from '@/lib/beep';

export interface DueMedicationReminder {
  id: string;
  scheduledAt: string;
  status: 'pending' | 'taken' | 'missed' | 'snoozed';
  medication: { name: string; dosage: string; instructions: string | null };
}

const POLL_MS = 30_000;
// How often an unacknowledged reminder re-beeps while it stays due — a real
// alarm should nag a little, not chime once and go silent for the rest of
// the day. But it must not nag for ever either: after MAX_BEEPS the banner
// stays on screen, silently, until someone answers it.
const RE_BEEP_MS = 5 * 60_000;
const MAX_BEEPS = 3;
// A reminder that was answered ("Taken", "Snooze", or hidden) stays quiet on this device even if
// the answer could not be saved for some reason (offline, a refused request). Without this the
// alert came straight back on the next check and beeped again.
const HIDE_MS = 30 * 60_000;
const SNOOZE_MS = 15 * 60_000;
const STORE_KEY = 'ec_med_alert_quiet';

type Quiet = Record<string, number>; // reminder id -> quiet until (ms since epoch; Infinity-like for taken)
const FOREVER = 8.64e15;

function readQuiet(): Quiet {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Quiet) : {};
    const now = Date.now();
    return Object.fromEntries(Object.entries(parsed).filter(([, until]) => until > now));
  } catch {
    return {};
  }
}
function writeQuiet(q: Quiet) {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(q));
  } catch {
    /* private mode: the in-memory copy still works for this visit */
  }
}

/** Web's answer to mobile's real scheduled-notification medicine alarm — this
 *  app has no reliable way to alert the elder while the tab/app is fully
 *  closed (same "no Web Push token collection yet" gap documented in
 *  components/reminder-alerts.tsx), so this polls GET /api/v1/health/reminders
 *  (already self-healing/idempotent, generates today's reminders on read)
 *  while the elder's tab is open, and plays an actual beep — not just the
 *  spoken TTS reminder-alerts.tsx uses — the moment a reminder's scheduledAt
 *  has passed and it's still pending. Shown by components/reminder-stack.tsx. */
export function useMedicineReminders() {
  const [queue, setQueue] = useState<DueMedicationReminder[]>([]);
  const [notice, setNotice] = useState('');
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const beepsRef = useRef<Record<string, { count: number; last: number }>>({});
  const quietRef = useRef<Quiet>({});
  const [actingId, setActingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    quietRef.current = readQuiet();

    async function poll() {
      try {
        const res = await fetch('/api/v1/health/reminders', { credentials: 'include' });
        const json = await res.json();
        if (cancelled || !json.success) return;

        const now = Date.now();
        quietRef.current = readQuiet();
        const due: DueMedicationReminder[] = (json.data as DueMedicationReminder[]).filter(
          (r) => r.status === 'pending' && new Date(r.scheduledAt).getTime() <= now && !(quietRef.current[r.id] > now),
        );

        const toBeep = due.filter((r) => {
          const seen = beepsRef.current[r.id];
          if (!seen) return true;
          return seen.count < MAX_BEEPS && now - seen.last >= RE_BEEP_MS;
        });
        if (toBeep.length > 0) {
          playMedicineBeep();
          speak(`Time for your medicine: ${toBeep.map((r) => r.medication.name).join(', ')}`);
          toBeep.forEach((r) => {
            const seen = beepsRef.current[r.id];
            beepsRef.current[r.id] = { count: (seen?.count ?? 0) + 1, last: now };
          });
        }

        // Keep the queue in sync with what is actually still due and pending — including when
        // nothing is: a dose confirmed elsewhere (the Health page's "Confirm taken") must
        // clear its banner here too, not leave it on screen.
        setQueue(due);
      } catch {
        // Silent — the next poll retries.
      }
    }

    poll();
    timerRef.current = setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  function quiet(id: string, forMs: number) {
    quietRef.current = { ...readQuiet(), [id]: forMs >= FOREVER ? FOREVER : Date.now() + forMs };
    writeQuiet(quietRef.current);
    setQueue((q) => q.filter((r) => r.id !== id));
  }

  async function act(id: string, status: 'taken' | 'snoozed') {
    setActingId(id);
    setNotice('');
    // Answer straight away on screen; the save follows. The person has done what was asked.
    quiet(id, status === 'taken' ? FOREVER : SNOOZE_MS);
    try {
      const res = await fetch(`/api/v1/health/reminders/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('not saved');
    } catch {
      // Not saved: stay quiet for a while, then ask again, and say so plainly.
      quiet(id, SNOOZE_MS);
      // The words are chosen by the stack, in the elder's language.
      setNotice(status === 'taken' ? 'taken_not_saved' : 'later_not_saved');
      window.setTimeout(() => setNotice(''), 8000);
    } finally {
      setActingId(null);
    }
  }

  return { queue, notice, act, hide: (id: string) => quiet(id, HIDE_MS), actingId };
}
