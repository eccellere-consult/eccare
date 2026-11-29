'use client';

import { useEffect, useRef, useState } from 'react';
import { speak } from '@/lib/speech';

export interface DueReminder {
  id: string;
  message: string;
  remindAt: string;
}

const POLL_MS = 30_000;

/** Polls for due voice-created reminders while the elder's app is open and hands them to
 *  components/reminder-stack.tsx, which shows them one at a time; each is also spoken — the in-app stand-in for real push
 *  delivery (see app/api/v1/voice/reminders/due/route.ts for why: this app has no
 *  Web Push token collection yet). Only fires while a tab is open; a reminder set
 *  for 4pm won't reach the elder if the app isn't open at 4pm. */
export function useVoiceReminders() {
  const [queue, setQueue] = useState<DueReminder[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function poll() {
      try {
        const res = await fetch('/api/v1/voice/reminders/due', { credentials: 'include' });
        const json = await res.json();
        if (cancelled || !json.success || json.data.length === 0) return;

        const due: DueReminder[] = json.data;
        setQueue((q) => [...q, ...due]);
        due.forEach((r) => speak(`Reminder: ${r.message}`));
      } catch {
        // Silent — the next poll retries; a transient network blip shouldn't show
        // an error the elder can't act on.
      }
    }

    poll();
    timerRef.current = setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  function dismiss(id: string) {
    setQueue((q) => q.filter((r) => r.id !== id));
  }

  return { queue, dismiss };
}
