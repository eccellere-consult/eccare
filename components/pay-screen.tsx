'use client';

import { useState } from 'react';
import Link from 'next/link';
import { PaymentsDue } from '@/components/payments-due';
import { BillPaySection } from '@/components/bill-pay-section';
import { useLanguage } from '@/lib/i18n/language-context';
import { t as translate, type TranslationKey } from '@/lib/i18n/dictionary';

/**
 * Everything one person owes, on one screen: association fees and household bills still to pay,
 * then what is already paid. Before this, fees were under "Payments" and bills under Services >
 * Bill Pay, and an elder had to know which was which. Each kind is still paid by its own, unchanged
 * payment code; this only puts them side by side.
 */
export function PayScreen({ elderUserId }: { elderUserId: string }) {
  const lang = useLanguage();
  const t = (key: TranslationKey) => translate(key, lang?.language ?? 'en');
  const [billsDue, setBillsDue] = useState(0);
  return (
    <div className="flex flex-col gap-6">
      <PaymentsDue
        elderUserId={elderUserId}
        otherDueCount={billsDue}
        between={<BillPaySection elderUserId={elderUserId} dueOnly onDueCount={setBillsDue} />}
      />
      <Link
        href={`/services/bill-pay?elderUserId=${elderUserId}`}
        className="flex min-h-12 items-center justify-center rounded-xl border border-border bg-surface px-4 text-center font-semibold text-primary-600"
      >
        {t('shared.pay.manageBills')}
      </Link>
    </div>
  );
}
