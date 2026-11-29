'use client';

import { useEffect, useRef } from 'react';
import { Bell, Check, Clock, Pill, X } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/language-context';
import { t as translate, type TranslationKey } from '@/lib/i18n/dictionary';
import { useMedicineReminders } from '@/components/medicine-alerts';
import { useVoiceReminders } from '@/components/reminder-alerts';

/**
 * Every reminder that is due, shown ONE at a time in one place at the bottom of the screen.
 *
 * Before this, each voice reminder was its own pop-up at the top and each medicine its own pop-up
 * at the bottom. Four or five at once covered the page, including the Emergency card. Now there is
 * a single card: medicines first (they have a time), then other reminders, with "Reminder 1 of 5"
 * and "4 more after this one" so the elder knows there is more without having to read it all at
 * once. Answering one brings up the next. The top of the screen is never covered.
 *
 * The checking, the beep and the "stay quiet after it was answered" rules are unchanged; they live
 * in the two hooks.
 */
export function ReminderStack() {
  const lang = useLanguage();
  const t = (key: TranslationKey) => translate(key, lang?.language ?? 'en');
  const medicines = useMedicineReminders();
  const voice = useVoiceReminders();

  // The card floats over the bottom of the page. So that nothing under it is ever out of reach (the
  // last button on a screen could not be scrolled clear of it), the card tells the page how tall it
  // is, and the page leaves that much empty room at its end (--reminder-space, used in app-shell).
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = document.documentElement;
    const el = box.current;
    if (!el) {
      root.style.removeProperty('--reminder-space');
      return;
    }
    const tell = () => root.style.setProperty('--reminder-space', `${Math.ceil(el.getBoundingClientRect().height)}px`);
    tell();
    const watch = new ResizeObserver(tell);
    watch.observe(el);
    return () => {
      watch.disconnect();
      root.style.removeProperty('--reminder-space');
    };
  });

  const total = medicines.queue.length + voice.queue.length;
  const medicine = medicines.queue[0];
  const other = medicine ? undefined : voice.queue[0];
  const notice =
    medicines.notice === 'taken_not_saved' ? t('reminder.takenNotSaved') : medicines.notice === 'later_not_saved' ? t('reminder.laterNotSaved') : '';

  if (total === 0 && !notice) return null;

  const big = 'flex min-h-12 min-w-0 flex-1 basis-28 text-center items-center justify-center gap-2 rounded-xl px-3 text-lg font-bold disabled:opacity-60';
  const close = 'flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-text-secondary hover:bg-primary-50 hover:text-text';

  return (
    // bottom-20 on a phone clears the fixed bottom bar; the card never reaches the top of the screen.
    <div ref={box} className="fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 p-3 md:bottom-4" aria-live="polite">
      {notice && (
        <p role="status" className="w-full max-w-md rounded-xl border border-accent-100 bg-accent-50 px-4 py-2 text-base font-semibold text-accent-900 shadow-lg">
          {notice}
        </p>
      )}

      {(medicine || other) && (
        <div className={`flex w-full max-w-md flex-col gap-1.5 rounded-2xl border-2 bg-surface px-4 py-2.5 shadow-xl ${medicine ? 'border-danger-600' : 'border-accent-600'}`}>
          {total > 1 && (
            <p className="flex flex-wrap justify-between gap-x-3 text-sm font-bold text-text-secondary">
              <span>{t('reminder.count').replace('{n}', '1').replace('{total}', String(total))}</span>
              <span className="text-primary-600">{t(total === 2 ? 'reminder.oneMore' : 'reminder.more').replace('{n}', String(total - 1))}</span>
            </p>
          )}

          {medicine && (
            <>
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-danger-50">
                  <Pill className="h-5 w-5 text-danger-600" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-lg font-bold leading-snug text-text">
                    {medicine.medication.name} — {medicine.medication.dosage}
                  </p>
                  {medicine.medication.instructions && <p className="text-sm text-text-secondary">{medicine.medication.instructions}</p>}
                </div>
                <button onClick={() => medicines.hide(medicine.id)} aria-label={t('reminder.hide')} className={close}>
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => medicines.act(medicine.id, 'taken')} disabled={medicines.actingId === medicine.id} className={`${big} bg-success-600 text-white`}>
                  <Check className="h-6 w-6" /> {t('reminder.taken')}
                </button>
                <button onClick={() => medicines.act(medicine.id, 'snoozed')} disabled={medicines.actingId === medicine.id} className={`${big} border border-border text-text`}>
                  <Clock className="h-6 w-6" /> {t('reminder.later')}
                </button>
              </div>
            </>
          )}

          {other && (
            <>
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-50">
                  <Bell className="h-5 w-5 text-accent-600" />
                </span>
                <p className="min-w-0 flex-1 text-lg font-semibold text-text">{other.message}</p>
              </div>
              <button onClick={() => voice.dismiss(other.id)} className={`${big} bg-primary-600 text-white`}>
                <Check className="h-6 w-6" /> {t('reminder.ok')}
              </button>
            </>
          )}

        </div>
      )}
    </div>
  );
}
