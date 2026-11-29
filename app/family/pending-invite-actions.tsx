'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { buildWaLink } from '@/lib/whatsapp';

/** An invite waits until the elder signs in and accepts, and EC cannot message them by itself. So the
 *  caregiver gets a ready WhatsApp message to send, and a way to take the invite back. */
export function PendingInviteActions({ inviteId, elderName, elderPhone }: { inviteId: string; elderName: string; elderPhone: string | null }) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const message = `Namaste ${elderName}. I have invited you on EC so I can help look after your medicines and be there in an emergency. Please open https://eccare.in, sign in, and tap Accept on the home screen.`;

  async function cancel() {
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/v1/family/invites/${inviteId}`, { method: 'DELETE', credentials: 'include' });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) throw new Error();
      router.refresh();
    } catch {
      setError('Could not cancel the invite. Please try again.');
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-text-secondary">
        {elderName} has not accepted yet. They need to sign in to EC and tap Accept. A message from you helps.
      </p>
      <div className="flex flex-wrap gap-3">
        {elderPhone && (
          <a
            href={buildWaLink(elderPhone, message)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-11 items-center gap-2 rounded-xl bg-success-50 px-4 font-semibold text-success-600"
          >
            <MessageCircle className="h-5 w-5" />
            Remind on WhatsApp
          </a>
        )}
        {asking ? (
          <>
            <Button variant="danger" disabled={busy} onClick={cancel}>
              {busy ? 'Cancelling…' : 'Yes, cancel invite'}
            </Button>
            <Button variant="outline" disabled={busy} onClick={() => setAsking(false)}>
              Keep it
            </Button>
          </>
        ) : (
          <Button variant="outline" onClick={() => setAsking(true)}>
            Cancel invite
          </Button>
        )}
      </div>
      {error && <p className="text-sm font-semibold text-danger-600">{error}</p>}
    </div>
  );
}
