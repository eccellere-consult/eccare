'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useFamilyPlanPay } from '@/components/family-subscription-gate';

/** How to continue after the trial. On the website: pay monthly or yearly. Inside the Android app
 *  Google Play allows no price and no pay button for a digital plan, so the app only offers to send
 *  the details outside the app (email, WhatsApp), exactly as the expired-plan screen does. */
export function PlanActions({ inApp }: { inApp: boolean }) {
  return (
    <Card className="mt-4">
      <CardContent className="py-5">
        <p className="text-lg font-bold text-text">Continue after the trial</p>
        {inApp ? <SendDetails /> : <PayButtons />}
      </CardContent>
    </Card>
  );
}

function PayButtons() {
  const { state, busy, error, pay } = useFamilyPlanPay();
  return (
    <>
      <p className="mt-1 text-text-secondary">Pay now and keep every trial day: the paid time starts when the trial ends.</p>
      {state ? (
        <div className="mt-4 flex flex-col gap-3">
          <Button size="lg" className="h-auto min-h-14 flex-wrap justify-between gap-x-4 py-3" disabled={busy !== null} onClick={() => pay('monthly')}>
            <span>{busy === 'monthly' ? 'Opening payment…' : 'Pay monthly'}</span>
            <span>₹{state.monthlyPrice} / month</span>
          </Button>
          <Button size="lg" variant="outline" className="h-auto min-h-14 flex-wrap justify-between gap-x-4 py-3" disabled={busy !== null} onClick={() => pay('annual')}>
            <span>{busy === 'annual' ? 'Opening payment…' : 'Pay yearly'}</span>
            <span>₹{state.annualPrice} / year</span>
          </Button>
        </div>
      ) : (
        <p className="mt-4 text-sm text-text-secondary">Loading prices…</p>
      )}
      {error && <p className="mt-3 text-sm font-semibold text-danger-600">{error}</p>}
    </>
  );
}

function SendDetails() {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  async function send() {
    setBusy(true);
    setError('');
    setNote('');
    try {
      const r = await fetch('/api/v1/family/subscription/send-pay-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({}),
      }).then((res) => res.json());
      if (!r.success) throw new Error(r.error?.message || 'We could not send the details just now.');
      setNote(r.data?.sent ? 'Sent. Please check your email or WhatsApp.' : 'We sent the details a moment ago. Please check your email or WhatsApp.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We could not send the details just now.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <p className="mt-1 text-text-secondary">We send the details to your email and WhatsApp.</p>
      <Button size="lg" className="mt-4 w-full" disabled={busy} onClick={send}>
        {busy ? 'Sending…' : 'Send me the details'}
      </Button>
      {note && <p className="mt-3 text-sm font-semibold text-success-600">{note}</p>}
      {error && <p className="mt-3 text-sm font-semibold text-danger-600">{error}</p>}
    </>
  );
}
