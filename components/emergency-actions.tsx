'use client';

import { useState } from 'react';
import { AlertTriangle, Ambulance, Shield, Phone } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/lib/i18n/language-context';
import { t as translate, type TranslationKey } from '@/lib/i18n/dictionary';
import { HelpCountdown } from '@/components/sos/help-countdown';
import { getLocation, useSos } from '@/components/sos/use-sos';

const AMBULANCE_NUMBER = '108';
const POLICE_NUMBER = '100';

/**
 * The emergency card: "Need help now", ambulance and police.
 *
 * "Need help now" opens the whole-screen countdown (components/sos/help-countdown.tsx), the same one
 * the help button on every screen uses. Ambulance and police ask once, in the page itself, and the
 * answer is a real call button: no browser OK/Cancel box, which looks like an error and differs
 * from phone to phone. A call to 108 or 100 is also recorded as an alert, so family see it in the
 * SOS history with a map link and are notified the same way.
 *
 * `compact` is for a caregiver's home screen, where the parent's status comes first and their own
 * emergency buttons are one small row.
 */
export function EmergencyActions({ compact = false }: { compact?: boolean }) {
  const lang = useLanguage();
  const language = lang?.language ?? 'en';
  const t = (key: TranslationKey) => translate(key, language);
  const sendSos = useSos(language);

  const [helpOpen, setHelpOpen] = useState(false);
  const [asking, setAsking] = useState<'ambulance' | 'police' | null>(null);
  const number = asking === 'police' ? POLICE_NUMBER : AMBULANCE_NUMBER;

  /** The call itself is the priority: the alert is recorded alongside it, never before it. */
  function recordDial(kind: 'ambulance' | 'police') {
    getLocation()
      .then((at) => sendSos(kind, at))
      .catch(() => {});
    setAsking(null);
  }

  const buttons = (
    <>
      <Button variant="danger" size="lg" className="flex-1" onClick={() => setHelpOpen(true)}>
        <AlertTriangle className="h-6 w-6" />
        {t('elder.home.needHelpNow')}
      </Button>
      <Button variant="outline" size="lg" className="flex-1 border-danger-600 text-danger-600" onClick={() => setAsking('ambulance')}>
        <Ambulance className="h-6 w-6" />
        {t('elder.home.callAmbulance')}
      </Button>
      <Button variant="outline" size="lg" className="flex-1 border-danger-600 text-danger-600" onClick={() => setAsking('police')}>
        <Shield className="h-6 w-6" />
        {t('elder.home.callPolice')}
      </Button>
    </>
  );

  const question = asking && (
    <div className="rounded-2xl border border-danger-600/30 bg-danger-50 p-4" role="alertdialog" aria-live="assertive">
      <p className="text-lg font-bold text-danger-900">
        {t(asking === 'police' ? 'elder.home.confirmPolice' : 'elder.home.confirmAmbulance').replace('{number}', number)}
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <a
          href={`tel:${number}`}
          onClick={() => recordDial(asking)}
          className="flex min-h-14 items-center justify-center gap-2 rounded-xl bg-danger-600 px-4 text-lg font-bold text-white"
        >
          <Phone className="h-6 w-6" aria-hidden />
          {t('elder.help.callNow').replace('{number}', number)}
        </a>
        <button type="button" onClick={() => setAsking(null)} className="min-h-14 rounded-xl border border-border bg-surface px-4 text-lg font-bold text-text">
          {t('common.cancel')}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {compact ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm font-semibold text-text-secondary">Need help yourself?</p>
          <div className="flex flex-col gap-3 sm:flex-row">{buttons}</div>
          {question}
        </div>
      ) : (
        <Card className="border-danger-100">
          <CardHeader>
            <CardTitle className="text-danger-900">{t('elder.home.emergencyTitle')}</CardTitle>
            <CardDescription>{t('elder.home.emergencySub')}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row">{buttons}</CardContent>
          {question && <CardContent className="pt-0">{question}</CardContent>}
        </Card>
      )}
      {helpOpen && <HelpCountdown onClose={() => setHelpOpen(false)} />}
    </>
  );
}
