import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { notifyCustomer, openDeliveryJob } from '@/lib/delivery-jobs';
import { refundPayment } from '@/lib/razorpay';

const schema = z.object({ status: z.enum(['confirmed', 'delivered', 'cancelled']) });

const fail = (code: string, message: string, status: number) =>
  NextResponse.json({ success: false, error: { code, message } }, { status });

// Only these two (status, current-status) pairs are legal — everything else
// (skipping a step, moving backward, acting on an already-closed/cancelled
// order) is rejected. `cancelled` is only reachable from `paid`, matching the
// existing "nothing to cancel before payment went through" rule unchanged.
const ALLOWED_TRANSITIONS: Record<string, 'paid' | 'confirmed'> = {
  confirmed: 'paid',
  cancelled: 'paid',
  delivered: 'confirmed',
};

/** Provider moves a `paid` order to `confirmed` (accepted/fulfilling) or
 *  `cancelled`, or a `confirmed` order to `delivered` (physical handoff
 *  done) — `closed` is customer-only, see POST /api/v1/orders/[id]/close. */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await getAuthUser(req);
  if (!auth) return fail('UNAUTHORIZED', 'Please log in.', 401);
  if (auth.role !== 'provider') return fail('FORBIDDEN', 'Providers only.', 403);

  const { id } = await params;
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return fail('INVALID_INPUT', 'Please check the details and try again.', 400);

  const provider = await prisma.serviceProvider.findUnique({ where: { userId: auth.userId } });
  if (!provider) return fail('NOT_FOUND', 'Provider profile not found.', 404);

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) return fail('NOT_FOUND', 'Order not found.', 404);
  if (order.providerId !== provider.id) return fail('FORBIDDEN', "You don't have access to this order.", 403);

  const requiredCurrentStatus = ALLOWED_TRANSITIONS[parsed.data.status];
  if (order.status !== requiredCurrentStatus) {
    return fail('INVALID_STATE', 'This order has already moved on. The list has been refreshed; please check it again.', 409);
  }

  // An order an EC delivery partner is bringing is marked delivered by the partner at the door
  // (with the customer's handover code), not by the shop.
  if (parsed.data.status === 'delivered') {
    const job = await prisma.deliveryJob.findUnique({ where: { orderId: id }, select: { status: true } });
    if (job && job.status !== 'cancelled') {
      return fail('EC_DELIVERY', 'An EC delivery partner is bringing this order. It is marked delivered when they hand it over.', 409);
    }
  }

  // Declining an order the customer paid for online sends their money back, in full, before the
  // order is cancelled. If the refund cannot be made, nothing changes: an order must never end up
  // cancelled with the customer's money still held.
  let refundId: string | null = null;
  if (parsed.data.status === 'cancelled' && order.paymentMethod === 'razorpay' && order.razorpayPaymentId && !order.refundId) {
    try {
      const refund = await refundPayment(order.razorpayPaymentId, Number(order.totalAmount), false);
      refundId = refund.id;
    } catch (err) {
      const e = err as { error?: { description?: string }; message?: string } | null;
      console.error('Order refund failed:', e?.error?.description || e?.message || err);
      return fail('REFUND_FAILED', "The customer's money could not be sent back just now, so the order was not declined. Please try again in a minute.", 502);
    }
  }

  const updated = await prisma.order.update({
    where: { id },
    data: { status: parsed.data.status, ...(refundId ? { refundId, refundedAt: new Date() } : {}) },
  });

  if (parsed.data.status === 'cancelled') {
    await notifyCustomer(
      id,
      'Your order was cancelled',
      refundId ? 'The shop could not take this order. Your money is being refunded to the way you paid. It can take 5-7 days.' : 'The shop could not take this order.',
    );
  }

  // Accepting the order opens its delivery (only when it has an EC delivery charge).
  if (parsed.data.status === 'confirmed') {
    await openDeliveryJob(id).catch((err) => console.error('Opening delivery failed:', err instanceof Error ? err.message : err));
  }
  return NextResponse.json({ success: true, data: { ...updated, refunded: Boolean(refundId) } });
}
