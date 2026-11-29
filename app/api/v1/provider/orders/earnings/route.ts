import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { summariseEarnings } from '@/lib/shop-earnings';

/** A shop's own sales for today and the last 7 days, the EC fee on them, and what the shop receives
 *  (lib/shop-earnings.ts has the rules). Only ever the caller's own orders. */
export async function GET(req: NextRequest) {
  const auth = await getAuthUser(req);
  if (!auth || auth.role !== 'provider') {
    return NextResponse.json({ success: false, error: { code: 'FORBIDDEN', message: 'Providers only.' } }, { status: 403 });
  }
  const provider = await prisma.serviceProvider.findUnique({ where: { userId: auth.userId }, select: { id: true } });
  if (!provider) return NextResponse.json({ success: true, data: summariseEarnings([]) });

  const since = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000); // a day more than needed; the rules trim it
  const orders = await prisma.order.findMany({
    where: {
      providerId: provider.id,
      status: { in: ['paid', 'confirmed', 'delivered', 'closed'] },
      OR: [{ paidAt: { gte: since } }, { paidAt: null, createdAt: { gte: since } }],
    },
    select: { status: true, totalAmount: true, deliveryCharge: true, platformFeeAmount: true, paidAt: true, createdAt: true },
  });
  const summary = summariseEarnings(
    orders.map((o) => ({
      status: o.status,
      totalAmount: Number(o.totalAmount),
      deliveryCharge: o.deliveryCharge === null ? null : Number(o.deliveryCharge),
      platformFeeAmount: o.platformFeeAmount === null ? null : Number(o.platformFeeAmount),
      paidAt: o.paidAt,
      createdAt: o.createdAt,
    })),
  );
  return NextResponse.json({ success: true, data: summary });
}
