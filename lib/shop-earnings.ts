/**
 * What a shop has earned, for the summary on its Orders page. Pure, so it can be tested.
 *
 * - Counted: orders the customer has paid for or that are on their way or done (paid, confirmed,
 *   delivered, closed). Not counted: unpaid and cancelled orders.
 * - "Sales" is the goods only. A delivery charge belongs to the delivery partner, never the shop.
 * - "EC fee" is the fee recorded on the order when it was paid online. A cash-on-delivery order has
 *   no recorded fee, so it counts as zero here.
 * - An order belongs to the day it was paid (online) or placed (cash on delivery), by India time.
 */
export interface EarningOrder {
  status: string;
  totalAmount: number;
  deliveryCharge: number | null;
  platformFeeAmount: number | null;
  paidAt: Date | string | null;
  createdAt: Date | string;
}

export interface EarningsSummary {
  today: number;
  week: number;
  weekFee: number;
  weekReceive: number;
  weekOrders: number;
}

const COUNTED = new Set(['paid', 'confirmed', 'delivered', 'closed']);
const IST_OFFSET_MS = 330 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const round = (n: number) => Math.round(n * 100) / 100;

/** The India calendar day an instant falls on, as a day number. */
const istDay = (at: Date | string | number) => Math.floor((new Date(at).getTime() + IST_OFFSET_MS) / DAY_MS);

export function summariseEarnings(orders: EarningOrder[], now: Date | number = Date.now()): EarningsSummary {
  const today = istDay(now);
  const out: EarningsSummary = { today: 0, week: 0, weekFee: 0, weekReceive: 0, weekOrders: 0 };
  for (const o of orders) {
    if (!COUNTED.has(o.status)) continue;
    const day = istDay(o.paidAt ?? o.createdAt);
    const age = today - day;
    if (age < 0 || age > 6) continue; // the last 7 days, today included
    const goods = Math.max(0, o.totalAmount - (o.deliveryCharge ?? 0));
    const fee = Math.min(goods, Math.max(0, o.platformFeeAmount ?? 0));
    out.week += goods;
    out.weekFee += fee;
    out.weekOrders += 1;
    if (age === 0) out.today += goods;
  }
  out.today = round(out.today);
  out.week = round(out.week);
  out.weekFee = round(out.weekFee);
  out.weekReceive = round(out.week - out.weekFee);
  return out;
}
