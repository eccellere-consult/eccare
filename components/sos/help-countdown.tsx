'use client';

import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, MessageCircle, X } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/language-context';
import { t as translate, type TranslationKey } from '@/lib/i18n/dictionary';
import { buildWaLink } from '@/lib/whatsapp';
import { useSos, type SosResult } from './use-sos';

const SECONDS = 5;

/**
 * The whole-screen "help is being sent" step. It replaces the browser's small OK/Cancel box, which
 * looks like an error and is easy to dismiss by mistake. One tap on a help button opens this; the
 * alert goes out by itself after five seconds, at once with "Send now", or not at all with the big
 * cancel button. Speed for a real emergency, and a clear way out for a slip of the thumb.
 */
export function HelpCountdown({ onClose }: { onClose: () => void }) {
  const lang = useLanguage();
  const language = lang?.language ?? 'en';
  const t = (key: TranslationKey) => translate(key, language);
  const sendSos = useSos(language);

  const [left, setLeft] = useState(SECONDS);
  const [phase, setPhase] = useState<'counting' | 'sending' | 'sent' | 'failed'>('counting');
  const [result, setResult] = useState<SosResult | null>(null);
  const started = useRef(false);

  async function send() {
    if (started.current) return;
    started.current = true;
    setPhase('sending');
    const r = await sendSos('manual');
    setResult(r);
    setPhase(r.ok ? 'sent' : 'failed');
    if (!r.ok) started.current = false;
  }

  useEffect(() => {
    if (phase !== 'counting') return;
    if (left <= 0) {
      send();
      return;
    }
    const timer = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, phase]);

  return (
    <div role="alertdialog" aria-modal="true" aria-live="assertive" className="fixed inset-0 z-[70] flex flex-col items-center justify-center gap-6 bg-danger-600 p-6 text-center text-white">
      {phase === 'counting' && (
        <>
          <AlertTriangle className="h-16 w-16" aria-hidden />
          <p className="text-2xl font-bold">{t('elder.help.sendingIn').replace('{n}', String(left))}</p>
          <p className="text-8xl font-black tabular-nums" aria-hidden>{left}</p>
          <button type="button" onClick={send} className="min-h-16 w-full max-w-sm rounded-2xl bg-white px-6 text-xl font-bold text-danger-600">
            {t('elder.help.sendNow')}
          </button>
          <button type="button" onClick={onClose} className="min-h-16 w-full max-w-sm rounded-2xl border-2 border-white px-6 text-xl font-bold text-white">
            {t('elder.help.dontSend')}
          </button>
        </>
      )}

      {phase === 'sending' && (
        <>
          <AlertTriangle className="h-16 w-16 animate-pulse" aria-hidden />
          <p className="text-3xl font-bold">{t('elder.home.sosSending')}</p>
        </>
      )}

      {phase === 'sent' && result && (
        <>
          <CheckCircle2 className="h-16 w-16" aria-hidden />
          <p className="text-3xl font-bold">{t('elder.home.sosSuccess')}</p>
          {result.recipients.length > 0 && (
            <div className="flex w-full max-w-sm flex-col gap-3">
              <p className="text-lg font-semibold">{t('elder.help.tellOnWhatsApp')}</p>
              {result.recipients.map((r) => (
                <a
                  key={r.phone}
                  href={buildWaLink(r.phone, result.message)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-white px-4 text-lg font-bold text-success-600"
                >
                  <MessageCircle className="h-6 w-6" aria-hidden />
                  {r.name}
                </a>
              ))}
            </div>
          )}
          <button type="button" onClick={onClose} className="min-h-14 w-full max-w-sm rounded-2xl border-2 border-white px-6 text-lg font-bold text-white">
            <X className="mr-2 inline h-5 w-5" aria-hidden />
            {t('elder.help.close')}
          </button>
        </>
      )}

      {phase === 'failed' && (
        <>
          <AlertTriangle className="h-16 w-16" aria-hidden />
          <p className="text-2xl font-bold">{result?.error || t('elder.home.sosErrorGeneric')}</p>
          <button type="button" onClick={send} className="min-h-16 w-full max-w-sm rounded-2xl bg-white px-6 text-xl font-bold text-danger-600">
            {t('elder.help.tryAgain')}
          </button>
          <a href="tel:108" className="flex min-h-16 w-full max-w-sm items-center justify-center rounded-2xl border-2 border-white px-6 text-xl font-bold text-white">
            {t('elder.help.callNow').replace('{number}', '108')}
          </a>
          <button type="button" onClick={onClose} className="min-h-12 text-lg font-semibold underline">
            {t('elder.help.close')}
          </button>
        </>
      )}
    </div>
  );
}
