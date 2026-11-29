'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Users, PackageCheck, ShoppingBag } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CompanionCard } from '@/components/companion-card';
import { EmergencyActions } from '@/components/emergency-actions';
import { useLanguage } from '@/lib/i18n/language-context';
import { t as translate, type TranslationKey } from '@/lib/i18n/dictionary';

interface Invite {
  id: string;
  relationship: string;
  caregiverUser: { name: string; phone: string | null };
}

interface DailyQuote {
  text: string;
  author: string | null;
}

export function ElderHomeClient({
  userName,
  invites,
  quote,
}: {
  userName: string;
  invites: Invite[];
  quote: DailyQuote | null;
}) {
  const router = useRouter();
  const [pendingInvites, setPendingInvites] = useState(invites);
  const lang = useLanguage();
  const t = (key: TranslationKey) => translate(key, lang?.language ?? 'en');

  const [inviteFailed, setInviteFailed] = useState(false);

  async function respondToInvite(id: string, action: 'accept' | 'decline') {
    setInviteFailed(false);
    try {
      const res = await fetch(`/api/v1/family/invites/${id}`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || json?.success === false) throw new Error();
      // Only take the invite off the screen once it has really been saved.
      setPendingInvites((prev) => prev.filter((i) => i.id !== id));
      if (action === 'accept') router.refresh();
    } catch {
      setInviteFailed(true);
    }
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-text">{t('elder.home.hello')} {userName}</h1>
      <p className="mt-1 text-lg text-text-secondary">{t('elder.home.subtitle')}</p>

      {pendingInvites.length > 0 && (
        <div className="mt-6 flex flex-col gap-3">
          {pendingInvites.map((invite) => (
            <Card key={invite.id} className="border-accent-100 bg-accent-50">
              <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
                <p className="font-semibold text-accent-900">
                  {invite.caregiverUser.name} {t('elder.home.inviteConnectAs')} {invite.relationship.toLowerCase()}.
                </p>
                <div className="flex gap-2">
                  <Button onClick={() => respondToInvite(invite.id, 'accept')}>
                    {t('common.accept')}
                  </Button>
                  <Button variant="outline" onClick={() => respondToInvite(invite.id, 'decline')}>
                    {t('common.decline')}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {inviteFailed && (
            <p className="rounded-xl bg-danger-50 px-4 py-3 font-semibold text-danger-900" role="alert">
              {t('elder.home.inviteFailed')}
            </p>
          )}
        </div>
      )}

      <div className="mt-6">
        <EmergencyActions />
      </div>

      <div className="mt-4">
        <Link href="/elder/contacts">
          <Card className="transition-shadow hover:shadow-md">
            <CardContent className="flex items-center gap-4 py-8">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary-50">
                <Users className="h-7 w-7 text-primary-600" />
              </div>
              <div>
                <p className="text-lg font-bold text-text">{t('elder.home.callFamily')}</p>
                <p className="text-sm text-text-secondary">{t('elder.home.callFamilySub')}</p>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Two big doors: Services and the elder's orders. Community is in the bottom menu. */}
      <div className="mt-4 grid grid-cols-2 gap-4">
        {([
          ['/services', ShoppingBag, 'nav.services'],
          ['/elder/orders', PackageCheck, 'nav.orders'],
        ] as const).map(([href, Icon, key]) => (
          <Link key={href} href={href}>
            <Card className="h-full transition-shadow hover:shadow-md">
              <CardContent className="flex flex-col items-center gap-2 py-6 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-50">
                  <Icon className="h-7 w-7 text-primary-600" />
                </div>
                <p className="text-lg font-bold text-text">{t(key)}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="mt-6">
        <CompanionCard />
      </div>

      {quote?.text && (
        <Card className="mt-6 border-accent-100 bg-accent-50">
          <CardContent className="py-5">
            <p className="text-lg font-semibold italic text-accent-900">&ldquo;{quote.text}&rdquo;</p>
            {quote.author && <p className="mt-2 text-sm text-accent-900/80">— {quote.author}</p>}
          </CardContent>
        </Card>
      )}

    </div>
  );
}
