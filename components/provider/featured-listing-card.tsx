'use client';

import { useEffect, useState } from 'react';
import { Megaphone } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { openRazorpayCheckout } from '@/lib/razorpay-checkout';
import { useInEcApp } from '@/components/use-in-ec-app';

interface Listing {
  elderCareCategory: string | null;
  isFeatured: boolean;
  featuredUntil: string | null;
  verificationStatus: 'pending' | 'verified' | 'rejected';
}

async function api(path: string, init?: RequestInit) {
  const res = await fetch(`/api/v1${path}`, { credentials: 'include', ...init });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) throw new Error(json?.error?.message || 'Something went wrong. Please try again.');
  return json.data;
}

/**
 * "Featured listing": pay to appear at the top of the Elder Care Services directory for 30 days.
 *
 * It lives with the other paid promotion, on Offers & ads, so a provider has one place to pay to be
 * seen. Until Offers & ads is switched on it is also shown under the provider's business details,
 * so this already-working purchase is never out of reach. The payment itself is unchanged; it now
 * uses the shared payment window (lib/razorpay-checkout.ts) like the offers do.
 *
 * Renders nothing for a provider who is not in the Elder Care Services directory. Inside the Android
 * app it never offers the purchase: it only shows, to a provider who is already listed first, until when.
 */
export function FeaturedListingCard() {
  const [listing, setListing] = useState<Listing | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const inApp = useInEcApp();

  useEffect(() => {
    api('/provider/profile').then(setListing).catch(() => {});
  }, []);

  async function getFeatured() {
    setBusy(true);
    setError('');
    try {
      const order = await api('/provider/featured-ad', { method: 'POST' });
      const paid = await openRazorpayCheckout(order, 'Elder Care Services — featured listing (30 days)');
      if (!paid) return; // closed without paying
      setListing(
        await api('/provider/featured-ad/verify-payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(paid),
        }),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start payment. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (!listing?.elderCareCategory || inApp === null) return null;

  if (inApp) {
    if (!listing.isFeatured || !listing.featuredUntil) return null;
    return (
      <Card className="border-accent-100 bg-accent-50">
        <CardContent className="flex items-start gap-3 pt-6">
          <Megaphone className="h-6 w-6 shrink-0 text-accent-600" />
          <p className="text-sm text-text">You are listed first in Elder Care Services until {new Date(listing.featuredUntil).toLocaleDateString('en-IN')}.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-accent-100 bg-accent-50">
      <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-6">
        <div className="flex items-start gap-3">
          <Megaphone className="h-6 w-6 shrink-0 text-accent-600" />
          <div>
            <p className="font-bold text-text">Be listed first in Elder Care Services</p>
            <p className="mt-1 text-sm text-text-secondary">
              {listing.isFeatured && listing.featuredUntil
                ? `You are listed first until ${new Date(listing.featuredUntil).toLocaleDateString()}.`
                : 'Pay a flat fee to appear at the top of the Elder Care Services directory for 30 days.'}
            </p>
            {error && <p className="mt-1 text-sm text-danger-600">{error}</p>}
          </div>
        </div>
        {listing.verificationStatus === 'verified' ? (
          <Button onClick={getFeatured} disabled={busy}>
            {busy ? 'Opening payment…' : listing.isFeatured ? 'Extend 30 days' : 'Get listed first'}
          </Button>
        ) : (
          <p className="text-sm text-text-secondary">EC must verify your business first.</p>
        )}
      </CardContent>
    </Card>
  );
}
