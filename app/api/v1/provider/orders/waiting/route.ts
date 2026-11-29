import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';

/** How many orders are waiting on this shop: new ones to accept, and accepted ones to pack. A tiny
 *  answer, asked every half minute by the menu so the Orders link can show a number. */
export async function GET(req: NextRequest) {
  const auth = await getAuthUser(req);
  if (!auth || auth.role !== 'provider') {
    return NextResponse.json({ success: false, error: { code: 'FORBIDDEN', message: 'Providers only.' } }, { status: 403 });
  }
  const provider = await prisma.serviceProvider.findUnique({ where: { userId: auth.userId }, select: { id: true } });
  if (!provider) return NextResponse.json({ success: true, data: { newOrders: 0, toPack: 0 } });
  const [newOrders, toPack] = await Promise.all([
    prisma.order.count({ where: { providerId: provider.id, status: 'paid' } }),
    prisma.order.count({ where: { providerId: provider.id, status: 'confirmed' } }),
  ]);
  return NextResponse.json({ success: true, data: { newOrders, toPack } });
}
