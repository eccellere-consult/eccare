'use client';

import { useEffect, useRef, useState } from 'react';
import { Sparkles, Phone, CalendarDays, X } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { speak } from '@/lib/speech';
import { useLanguage } from '@/lib/i18n/language-context';
import { t as translate, type TranslationKey } from '@/lib/i18n/dictionary';

type Suggestion =
  | { type: 'appointment'; message: string }
  | { type: 'call'; message: string; phone: string };

interface Companion {
  greeting: string;
  moodLoggedToday: boolean;
  todaysMood: string | null;
  suggestions: Suggestion[];
}

const MOOD_OPTIONS: { value: 'great' | 'good' | 'okay' | 'low' | 'not_well'; emoji: string; key: TranslationKey }[] = [
  { value: 'great', emoji: '😊', key: 'companion.mood.great' },
  { value: 'good', emoji: '🙂', key: 'companion.mood.good' },
  { value: 'okay', emoji: '😐', key: 'companion.mood.okay' },
  { value: 'low', emoji: '😕', key: 'companion.mood.low' },
  { value: 'not_well', emoji: '😟', key: 'companion.mood.notWell' },
];

/** The AI Companion's proactive greeting on the elder home page — opens the
 *  conversation instead of waiting to be asked (mood check-in, an upcoming
 *  appointment, a nudge to call family). Fetches once on mount; the greeting is
 *  spoken best-effort (browsers vary on unprompted speechSynthesis, so the text is
 *  always shown regardless of whether audio plays). Dismissed suggestions and the
 *  "already spoken today" flag live in sessionStorage/localStorage only — nothing
 *  server-side to track, this is just a don't-repeat-yourself throttle. */
export function CompanionCard() {
  const [data, setData] = useState<Companion | null>(null);
  const [loggingMood, setLoggingMood] = useState(false);
  const [loggedMood, setLoggedMood] = useState<string | null>(null);
  const [dismissedTypes, setDismissedTypes] = useState<string[]>([]);
  const spokenRef = useRef(false);
  const lang = useLanguage();
  const language = lang?.language ?? 'en';
  const t = (key: TranslationKey) => translate(key, language);

  // Fetched when the card opens, and again whenever the language is switched at the top: the
  // greeting is written by the server in one language, so the old one must not be left on screen.
  // The language is sent with the request because the switch is saved a moment later than it shows.
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/v1/voice/companion?lang=${encodeURIComponent(language)}`, { credentials: 'include' })
      .then((r) => r.json())
      .then((j) => {
        if (cancelled || !j.success) return;
        setData(j.data);
        const todayKey = `ec_companion_spoken_${new Date().toDateString()}`;
        if (!spokenRef.current && !sessionStorage.getItem(todayKey)) {
          spokenRef.current = true;
          sessionStorage.setItem(todayKey, '1');
          speak(j.data.greeting, language);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [language]);

  async function logMood(mood: string) {
    setLoggingMood(true);
    try {
      const res = await fetch('/api/v1/health/mood', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ mood }),
      });
      const json = await res.json();
      if (json.success) setLoggedMood(mood);
    } finally {
      setLoggingMood(false);
    }
  }

  if (!data) return null;

  const moodKey = MOOD_OPTIONS.find((m) => m.value === (loggedMood ?? data.todaysMood ?? ''))?.key;
  const moodLabel = moodKey ? t(moodKey) : undefined;
  const alreadyLogged = data.moodLoggedToday || Boolean(loggedMood);
  const visibleSuggestions = data.suggestions.filter((s) => !dismissedTypes.includes(s.type));

  return (
    <Card className="border-accent-100 bg-accent-50">
      <CardContent className="py-5">
        <div className="flex flex-col gap-2 min-[380px]:flex-row min-[380px]:items-start min-[380px]:gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface">
            <Sparkles className="h-5 w-5 text-accent-600" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-lg font-semibold text-accent-900">{data.greeting}</p>

            {alreadyLogged ? (
              <p className="mt-2 text-base text-accent-900">
                {t('companion.toldUs').replace('{mood}', moodLabel ?? data.todaysMood ?? '')} 💚
              </p>
            ) : (
              <div className="mt-3">
                <p className="text-base font-semibold text-accent-900">{t('companion.howFeeling')}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {MOOD_OPTIONS.map((m) => (
                    <button
                      key={m.value}
                      onClick={() => logMood(m.value)}
                      disabled={loggingMood}
                      className="flex min-h-12 items-center gap-2 rounded-full border border-accent-100 bg-surface px-4 py-2 text-base font-semibold text-accent-900 shadow-sm transition-transform hover:scale-105 disabled:opacity-60"
                    >
                      <span className="text-xl">{m.emoji}</span> {t(m.key)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {visibleSuggestions.length > 0 && (
              <div className="mt-4 flex flex-col gap-2">
                {visibleSuggestions.map((s) => (
                  // The words get the full width; the buttons sit on their own line below. Side by side,
                  // a wider Call label (it differs by language) squeezed the sentence into a sliver.
                  <div key={s.type} className="flex flex-col gap-2 rounded-xl bg-surface px-3 py-2.5">
                    <p className="flex items-start gap-2 text-base text-text">
                      {s.type === 'appointment' ? (
                        <CalendarDays className="mt-1 h-4 w-4 shrink-0 text-primary-600" />
                      ) : (
                        <Phone className="mt-1 h-4 w-4 shrink-0 text-primary-600" />
                      )}
                      <span className="min-w-0 flex-1">{s.message}</span>
                    </p>
                    <div className="flex items-center gap-2">
                      {s.type === 'call' && (
                        <a
                          href={`tel:${s.phone}`}
                          className="flex min-h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-primary-600 px-4 text-base font-bold text-white"
                        >
                          <Phone className="h-5 w-5 shrink-0" />
                          {t('common.call')}
                        </a>
                      )}
                      <button
                        onClick={() => setDismissedTypes((d) => [...d, s.type])}
                        aria-label={t('elder.help.close')}
                        className="ml-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-text-secondary hover:bg-primary-50 hover:text-text"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
