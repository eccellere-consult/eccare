/** When a newly paid family-plan period ends. It starts from whichever is latest: now, a paid period
 *  still running, or a free trial still running. So paying early never costs days already owned.
 *  Pure, so it can be tested. */
export function paidPeriodEnd(
  now: Date,
  plan: { status: string; trialEndsAt: Date | null; currentPeriodEnd: Date | null },
  periodMs: number,
): Date {
  let start = now.getTime();
  if (plan.currentPeriodEnd && plan.currentPeriodEnd.getTime() > start) start = plan.currentPeriodEnd.getTime();
  if (plan.status === 'trialing' && plan.trialEndsAt && plan.trialEndsAt.getTime() > start) start = plan.trialEndsAt.getTime();
  return new Date(start + periodMs);
}
