'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { PackageCheck, Phone, Navigation, Bike, Banknote, BellRing, RefreshCw } from 'lucide-react';
import { playMedicineBeep } from '@/lib/beep';
import { mapsDirectionsUrl } from '@/lib/geo';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ShopDeliverySwitch } from '@/components/provider/shop-delivery-switch';

interface OrderItem {
  id: string;
  name: string;
  price: string;
  quantity: number;
}

interface Order {
  id: string;
  status: 'pending' | 'paid' | 'confirmed' | 'delivered' | 'closed' | 'cancelled';
  totalAmount: string;
  deliveryAddress: string;
  createdAt: string;
  items: OrderItem[];
  elderUser: { name: string; phone: string | null; location?: { lat: number; lng: number } | null };
  paymentMethod?: 'razorpay' | 'cod';
  deliveryCharge?: string | null;
  deliveryJob?: {
    id: string;
    status: 'open' | 'accepted' | 'picked_up' | 'delivered' | 'cancelled';
    cashToShop: string | null;
    cashHandedToShopAt: string | null;
    partner: { provider: { user: { name: string; phone: string | null } } } | null;
  } | null;
}

const JOB_LINE: Record<string, string> = {
  open: 'Finding an EC delivery partner',
  accepted: 'is coming to pick it up',
  picked_up: 'has picked it up and is on the way',
  delivered: 'delivered it',
  cancelled: 'Delivery cancelled',
};

/** What the shop reads on each order, in place of the system's own words. */
const STATUS_LABEL: Record<Order['status'], string> = {
  pending: 'Not paid yet',
  paid: 'New',
  confirmed: 'Accepted: pack it',
  delivered: 'Delivered',
  closed: 'Completed',
  cancelled: 'Cancelled',
};

const STATUS_VARIANT = {
  pending: 'muted',
  paid: 'accent',
  confirmed: 'default',
  delivered: 'accent',
  closed: 'success',
  cancelled: 'danger',
} as const;

async function api(path: string, init?: RequestInit) {
  const res = await fetch(`/api/v1${path}`, { credentials: 'include', ...init });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json?.error?.message || 'Something went wrong. Please try again.');
  }
  return json.data;
}

function OrderCard({
  order: o,
  busy,
  onDecide,
  onCashReceived,
}: {
  order: Order;
  busy: boolean;
  onDecide: (status: 'confirmed' | 'delivered' | 'cancelled') => void;
  onCashReceived: () => void;
}) {
  const job = o.deliveryJob && o.deliveryJob.status !== 'cancelled' ? o.deliveryJob : null;
  // Declining a paid order takes two taps, so a slip of the thumb cannot cancel it.
  const [declining, setDeclining] = useState(false);
  const partner = job?.partner?.provider.user;
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-bold text-text">{o.elderUser.name}</p>
            {o.elderUser.phone && (
              <a href={`tel:${o.elderUser.phone}`} className="mt-0.5 flex items-center gap-1.5 text-sm text-primary-600 hover:underline">
                <Phone className="h-3.5 w-3.5" />
                {o.elderUser.phone}
              </a>
            )}
          </div>
          <Badge variant={STATUS_VARIANT[o.status]}>{STATUS_LABEL[o.status]}</Badge>
        </div>
        <p className="mt-2 text-sm text-text-secondary">{o.deliveryAddress}</p>
        {o.elderUser.location && (
          <a
            href={mapsDirectionsUrl(o.elderUser.location)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 flex w-fit items-center gap-1.5 rounded-full bg-success-50 px-3 py-1.5 text-sm font-semibold text-success-600"
          >
            <Navigation className="h-4 w-4" />
            Directions to the house
          </a>
        )}
        <div className="mt-3 flex flex-col gap-1 border-t border-border pt-3 text-sm">
          {o.items.map((i) => (
            <div key={i.id} className="flex justify-between">
              <span>{i.name} × {i.quantity}</span>
              <span>₹{(Number(i.price) * i.quantity).toFixed(2)}</span>
            </div>
          ))}
          {o.deliveryCharge && (
            <div className="flex justify-between text-text-secondary">
              <span>EC delivery (goes to the delivery partner)</span>
              <span>₹{Number(o.deliveryCharge).toFixed(2)}</span>
            </div>
          )}
          <div className="mt-1 flex justify-between font-bold text-text">
            <span>Total</span>
            <span>₹{o.totalAmount}</span>
          </div>
          {o.paymentMethod === 'cod' && <p className="text-xs text-text-secondary">Cash on delivery</p>}
        </div>
        {job && (
          <div className="mt-3 rounded-xl border border-primary-100 bg-primary-50 p-3 text-sm">
            <p className="flex items-center gap-2 font-semibold text-text">
              <Bike className="h-4 w-4 shrink-0 text-primary-600" />
              {job.status === 'open' ? JOB_LINE.open : `${partner?.name ?? 'The delivery partner'} ${JOB_LINE[job.status]}`}
            </p>
            {partner?.phone && job.status !== 'delivered' && (
              <a href={`tel:${partner.phone}`} className="mt-1 flex w-fit items-center gap-1.5 text-primary-600 hover:underline">
                <Phone className="h-3.5 w-3.5" /> {partner.phone}
              </a>
            )}
            {job.status === 'open' && <p className="mt-1 text-text-secondary">Pack the order; the partner will call when they arrive.</p>}
            {job.cashToShop && job.status === 'delivered' && (
              job.cashHandedToShopAt ? (
                <p className="mt-2 flex items-center gap-1.5 font-semibold text-success-600">
                  <Banknote className="h-4 w-4" /> ₹{Number(job.cashToShop).toFixed(2)} cash received
                </p>
              ) : (
                <Button variant="outline" className="mt-2" disabled={busy} onClick={onCashReceived}>
                  <Banknote className="mr-1.5 h-4 w-4" /> I received ₹{Number(job.cashToShop).toFixed(2)} from the partner
                </Button>
              )
            )}
          </div>
        )}
        {o.status === 'paid' && !declining && (
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Button className="h-14 text-base" disabled={busy} onClick={() => onDecide('confirmed')}>
              {busy ? 'Saving…' : 'Accept order'}
            </Button>
            <Button className="h-14 text-base text-danger-600" variant="outline" disabled={busy} onClick={() => setDeclining(true)}>
              Decline
            </Button>
          </div>
        )}
        {o.status === 'paid' && declining && (
          <div className="mt-4 rounded-xl border border-danger-600/30 bg-danger-50 p-3">
            <p className="font-semibold text-danger-900">
              Decline this order? {o.paymentMethod === 'cod' ? '' : `The customer has paid ₹${o.totalAmount}. It is refunded to them in full. `}This cannot be undone.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Button className="h-12" variant="outline" disabled={busy} onClick={() => setDeclining(false)}>
                Keep the order
              </Button>
              <Button className="h-12" variant="danger" disabled={busy} onClick={() => onDecide('cancelled')}>
                {busy ? 'Saving…' : 'Yes, decline'}
              </Button>
            </div>
          </div>
        )}
        {o.status === 'confirmed' && !job && (
          <div className="mt-4">
            <Button className="h-14 w-full text-base" disabled={busy} onClick={() => onDecide('delivered')}>
              {busy ? 'Saving…' : 'I have delivered it'}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

const CHECK_EVERY_MS = 30_000;

const rupees = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export default function ProviderOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const seen = useRef<Set<string> | null>(null);
  const [earnings, setEarnings] = useState<{ today: number; week: number; weekFee: number; weekReceive: number; weekOrders: number } | null>(null);

  /** Loads the list. `quiet` is the half-minute check: no "Loading…", and a sound if a new order came in. */
  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const list: Order[] = await api('/provider/orders');
      const waiting = list.filter((o) => o.status === 'paid' || o.status === 'confirmed').map((o) => o.id);
      if (seen.current && waiting.some((id) => !seen.current!.has(id))) playMedicineBeep();
      seen.current = new Set(waiting);
      setOrders(list);
      setLoadFailed(false);
      // The summary is a nicety: if it cannot be read, the orders still show.
      api('/provider/orders/earnings').then(setEarnings).catch(() => {});
    } catch {
      // A failed check must not look like "no orders". Keep what is on screen and say so.
      setLoadFailed(true);
    } finally {
      if (!quiet) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') load(true);
    }, CHECK_EVERY_MS);
    return () => clearInterval(timer);
  }, [load]);

  async function act(id: string, run: () => Promise<unknown>, success: string) {
    setBusyId(id);
    setError('');
    setDone('');
    try {
      await run();
      setDone(success);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That did not save. Please try again.');
    } finally {
      await load(true);
      setBusyId(null);
    }
  }

  const cashReceived = (id: string) => act(id, () => api(`/provider/orders/${id}/cash-received`, { method: 'POST' }), 'Cash marked as received.');

  const DONE_LINE = { confirmed: 'Order accepted. Please pack it.', delivered: 'Marked as delivered.', cancelled: "Order declined. If the customer paid online, their money is being refunded." } as const;
  const decide = (id: string, status: 'confirmed' | 'delivered' | 'cancelled') =>
    act(
      id,
      () => api(`/provider/orders/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) }),
      DONE_LINE[status],
    );

  const fresh = orders.filter((o) => o.status === 'paid');
  const toPack = orders.filter((o) => o.status === 'confirmed');
  const awaitingConfirmation = orders.filter((o) => o.status === 'delivered');
  const history = orders.filter((o) => o.status === 'closed' || o.status === 'cancelled');

  const section = (title: string, list: Order[]) =>
    list.length > 0 && (
      <div>
        <h2 className="mb-3 text-lg font-bold text-text">
          {title} ({list.length})
        </h2>
        <div className="flex flex-col gap-3">
          {list.map((o) => (
            <OrderCard key={o.id} order={o} busy={busyId === o.id} onDecide={(status) => decide(o.id, status)} onCashReceived={() => cashReceived(o.id)} />
          ))}
        </div>
      </div>
    );

  return (
    <div>
      <h1 className="text-2xl font-bold text-text">Your orders</h1>
      <p className="mt-1 text-text-secondary">New orders appear here by themselves. Keep this page open to hear them arrive.</p>
      <ShopDeliverySwitch />

      {error && (
        <p className="mt-4 rounded-xl bg-danger-50 px-4 py-3 font-semibold text-danger-900" role="alert">
          {error}
        </p>
      )}
      {done && !error && (
        <p className="mt-4 rounded-xl bg-success-50 px-4 py-3 font-semibold text-success-600" role="status">
          {done}
        </p>
      )}
      {loadFailed && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-accent-50 px-4 py-3 font-semibold text-accent-900" role="alert">
          <span className="flex-1">Could not check for orders just now. Your internet may be off.</span>
          <Button variant="outline" onClick={() => load()}>
            <RefreshCw className="h-4 w-4" />
            Try again
          </Button>
        </div>
      )}

      <div className="mt-6">
        {loading ? (
          <p className="text-text-secondary">Loading…</p>
        ) : orders.length === 0 ? (
          !loadFailed && (
            <Card>
              <CardContent className="flex flex-col items-center gap-2 py-12 text-center text-text-secondary">
                <PackageCheck className="h-8 w-8 text-primary-600" />
                No orders yet.
              </CardContent>
            </Card>
          )
        ) : (
          <div className="flex flex-col gap-8">
            {fresh.length > 0 && (
              <div className="rounded-2xl border-2 border-accent-600 bg-accent-50 p-3">
                <h2 className="mb-3 flex items-center gap-2 text-xl font-bold text-accent-900">
                  <BellRing className="h-6 w-6" />
                  {fresh.length === 1 ? '1 new order. Accept it?' : `${fresh.length} new orders. Accept them?`}
                </h2>
                <div className="flex flex-col gap-3">
                  {fresh.map((o) => (
                    <OrderCard key={o.id} order={o} busy={busyId === o.id} onDecide={(status) => decide(o.id, status)} onCashReceived={() => cashReceived(o.id)} />
                  ))}
                </div>
              </div>
            )}
            {section('To pack and hand over', toPack)}
            {fresh.length === 0 && toPack.length === 0 && <p className="text-text-secondary">Nothing is waiting on you right now.</p>}
            {earnings && (
              <Card>
                <CardContent className="pt-6">
                  <h2 className="text-lg font-bold text-text">Your earnings</h2>
                  <div className="mt-3 grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-text-secondary">Today</p>
                      <p className="text-xl font-bold text-text">{rupees(earnings.today)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-text-secondary">Last 7 days ({earnings.weekOrders === 1 ? '1 order' : `${earnings.weekOrders} orders`})</p>
                      <p className="text-xl font-bold text-text">{rupees(earnings.week)}</p>
                    </div>
                    <div className="border-t border-border pt-3">
                      <p className="text-sm text-text-secondary">EC fee, last 7 days</p>
                      <p className="text-xl font-bold text-text">{rupees(earnings.weekFee)}</p>
                    </div>
                    <div className="border-t border-border pt-3">
                      <p className="text-sm text-text-secondary">You receive</p>
                      <p className="text-2xl font-bold text-success-600">{rupees(earnings.weekReceive)}</p>
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-text-secondary">
                    Sales of your items only. Delivery charges go to the delivery partner. Cancelled orders are not counted.
                  </p>
                </CardContent>
              </Card>
            )}
            {section('Delivered. Waiting for the customer to confirm', awaitingConfirmation)}
            {section('Finished', history)}
          </div>
        )}
      </div>
    </div>
  );
}
