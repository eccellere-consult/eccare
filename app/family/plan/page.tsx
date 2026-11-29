import Link from 'next/link';
import { headers } from 'next/headers';
import { prisma } from '@/lib/db';
import { getServerSession } from '@/lib/server-session';
import { getFamilySubscriptionState } from '@/lib/family-subscription';
import { isEcAppUserAgent } from '@/lib/family-pay-link';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PlanActions } from './plan-actions';

export const dynamic = 'force-dynamic';

const DAY_MS = 24 * 60 * 60 * 1000;
const day = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });

/** The family member's OWN plan, in one place: where the trial or paid period stands, and how to
 *  continue. House bills and association fees live under Payments, which this page points to.
 *  An expired plan never reaches here: the layout shows the pay gate instead. */
export default async function FamilyPlanPage() {
  const session = await getServerSession();
  if (!session) return null;
  const [state, relations] = await Promise.all([
    getFamilySubscriptionState(session.userId),
    prisma.familyRelation.findMany({
      where: { caregiverUserId: session.userId, inviteStatus: 'accepted' },
      select: { elderUser: { select: { name: true } } },
      take: 3,
    }),
  ]);
  const inApp = isEcAppUserAgent((await headers()).get('user-agent'));
  const elderNames = relations.map((r) => r.elderUser.name).filter(Boolean);
  const freeLine =
    elderNames.length === 1
      ? `${elderNames[0]}'s own account is always free and never stops.`
      : "Your elder's own account is always free and never stops.";

  const daysLeft = state.trialEndsAt ? Math.max(0, Math.ceil((state.trialEndsAt.getTime() - Date.now()) / DAY_MS)) : 0;

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="text-2xl font-bold text-text">Plan &amp; billing</h1>
      <p className="mt-1 text-text-secondary">Your own EC family plan.</p>

      {!state.exists && (
        <Card className="mt-5 border-success-100 bg-success-50">
          <CardContent className="py-5">
            <p className="text-sm font-semibold uppercase text-success-600">Included</p>
            <p className="mt-1 text-xl font-bold text-text">Nothing to pay</p>
            <p className="mt-1 text-text-secondary">Your family access is included with your account.</p>
          </CardContent>
        </Card>
      )}

      {state.exists && state.status === 'trialing' && state.trialEndsAt && (
        <Card className="mt-5 border-accent-100 bg-accent-50">
          <CardContent className="py-5">
            <p className="text-sm font-semibold uppercase text-accent-900">Free trial</p>
            <p className="mt-1 text-2xl font-bold text-text">
              {daysLeft === 0 ? 'Ends today' : daysLeft === 1 ? '1 day left' : `${daysLeft} days left`}
            </p>
            <p className="mt-1 text-text-secondary">
              Ends {day(state.trialEndsAt)}. Your family access pauses after that until the plan is paid.
            </p>
          </CardContent>
        </Card>
      )}

      {state.exists && state.status === 'active' && (
        <Card className="mt-5 border-success-100 bg-success-50">
          <CardContent className="py-5">
            <p className="text-sm font-semibold uppercase text-success-600">Plan active</p>
            <p className="mt-1 text-2xl font-bold text-text">
              {state.currentPeriodEnd ? `Paid until ${day(state.currentPeriodEnd)}` : 'Paid'}
            </p>
            <p className="mt-1 text-text-secondary">
              {state.billingCycle === 'annual' ? 'Yearly plan.' : 'Monthly plan.'} Nothing to pay now. You can pay for the next period when this one ends.
            </p>
          </CardContent>
        </Card>
      )}

      <Card className="mt-4 border-success-100 bg-success-50">
        <CardContent className="py-4">
          <p className="font-semibold text-success-600">{freeLine}</p>
        </CardContent>
      </Card>

      {state.exists && state.status === 'trialing' && <PlanActions inApp={inApp} />}

      <Card className="mt-4">
        <CardContent className="py-5">
          <p className="text-lg font-bold text-text">Looking for house bills?</p>
          <p className="mt-1 text-text-secondary">Association fees and household bills are under Payments.</p>
          <Button asChild variant="outline" className="mt-3 w-full">
            <Link href="/family/payments">Open Payments</Link>
          </Button>
        </CardContent>
      </Card>

      <p className="mt-4 text-sm text-text-secondary">Questions? Write to care@eccare.in</p>
    </div>
  );
}
