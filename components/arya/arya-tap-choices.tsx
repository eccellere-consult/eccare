'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Building2, HeartPulse, IndianRupee, Users, X } from 'lucide-react';
import { AryaAvatar } from '@/components/arya-avatar';
import { t as translate, type TranslationKey } from '@/lib/i18n/dictionary';

const CHOICES: { href: string; key: TranslationKey; icon: typeof Users }[] = [
  { href: '/elder/contacts', key: 'nav.contacts', icon: Users },
  { href: '/elder/health', key: 'nav.health', icon: HeartPulse },
  { href: '/community', key: 'nav.community', icon: Building2 },
  { href: '/elder/payments', key: 'nav.payments', icon: IndianRupee },
];

/**
 * Arya for a phone whose browser cannot listen. The elder still sees Arya, and tapping her opens
 * four large choices in place of the microphone, in the elder's language. Help is not one of them:
 * the red Help button is already on every screen.
 */
export function AryaTapChoices({ language }: { language: string }) {
  const [open, setOpen] = useState(false);
  const t = (key: TranslationKey) => translate(key, language);

  if (!open) {
    return (
      <div className="fixed bottom-20 right-4 z-40 h-[88px] w-[88px] md:bottom-6">
        <span className="pointer-events-none absolute right-[96px] top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-surface px-3 py-1.5 text-sm font-semibold text-primary-600 shadow-lg">
          {t('arya.ask')}
        </span>
        <button onClick={() => setOpen(true)} aria-label={t('arya.ask')} className="h-full w-full overflow-hidden rounded-full shadow-lg focus-visible:outline-4 focus-visible:outline-primary-600">
          <AryaAvatar active={false} size={88} />
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-x-3 bottom-20 z-40 mx-auto max-w-sm rounded-3xl border border-border bg-surface p-4 shadow-2xl md:bottom-6 md:right-4 md:left-auto" role="dialog" aria-label={t('arya.ask')}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-lg font-bold text-text">{t('arya.cannotListen')}</p>
        <button onClick={() => setOpen(false)} aria-label={t('elder.help.close')} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full hover:bg-primary-50">
          <X className="h-6 w-6" />
        </button>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {CHOICES.map(({ href, key, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-primary-50 p-3 text-center text-lg font-bold text-primary-900"
          >
            <Icon className="h-8 w-8 text-primary-600" />
            {t(key)}
          </Link>
        ))}
      </div>
    </div>
  );
}
