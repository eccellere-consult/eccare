import { prisma } from '@/lib/db';
import { sendPushToTokens } from '@/lib/push';
import { sendGenericEmail } from '@/lib/email';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

/**
 * Tells a shop it has a new order: a phone notification (when the shopkeeper uses the EC app) and
 * an email (when the shop has an email address and email is set up). The Orders page also checks
 * for new orders by itself while it is open. Never throws: a failed notice must not lose an order.
 */
export async function notifyShopOfNewOrder(orderId: string): Promise<void> {
  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: {
        totalAmount: true,
        paymentMethod: true,
        elderUser: { select: { name: true } },
        items: { select: { name: true, quantity: true } },
        provider: { select: { businessName: true, user: { select: { id: true, email: true } } } },
      },
    });
    if (!order) return;
    const amount = `₹${Number(order.totalAmount).toFixed(2)}`;
    const pay = order.paymentMethod === 'cod' ? 'cash on delivery' : 'paid';
    const body = `${order.elderUser.name} · ${amount} (${pay}). Open EC to see it.`;

    const tokens = await prisma.deviceToken.findMany({ where: { userId: order.provider.user.id }, select: { token: true } });
    await sendPushToTokens(tokens.map((t) => t.token), { title: 'New order', body, data: { type: 'shop_order', orderId } });

    if (order.provider.user.email) {
      const lines = order.items.map((i) => `<li>${esc(i.name)} × ${i.quantity}</li>`).join('');
      await sendGenericEmail(
        order.provider.user.email,
        `New order for ${order.provider.businessName}: ${amount}`,
        `<p>You have a new order from <strong>${esc(order.elderUser.name)}</strong> for <strong>${amount}</strong> (${pay}).</p><ul>${lines}</ul><p><a href="https://eccare.in/provider/orders">Open your orders in EC</a></p>`,
      );
    }
  } catch (err) {
    console.error('Shop order notice failed:', err instanceof Error ? err.message : err);
  }
}
