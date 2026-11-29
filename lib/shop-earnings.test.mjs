import test from 'node:test';
import assert from 'node:assert/strict';
import { summariseEarnings } from './shop-earnings.ts';

// 29 Nov 2026, 3 pm in India
const NOW = new Date('2026-11-29T09:30:00Z');
const order = (o) => ({ status: 'paid', totalAmount: 0, deliveryCharge: null, platformFeeAmount: null, paidAt: null, createdAt: NOW, ...o });

test('no orders is all zeros', () => {
  assert.deepEqual(summariseEarnings([], NOW), { today: 0, week: 0, weekFee: 0, weekReceive: 0, weekOrders: 0 });
});

test('sales are goods only: the delivery charge is not the shop\'s', () => {
  const s = summariseEarnings([order({ totalAmount: 660, deliveryCharge: 40, platformFeeAmount: 31, paidAt: NOW })], NOW);
  assert.equal(s.today, 620);
  assert.equal(s.week, 620);
  assert.equal(s.weekFee, 31);
  assert.equal(s.weekReceive, 589);
});

test('unpaid and cancelled orders are never counted', () => {
  const s = summariseEarnings([order({ status: 'pending', totalAmount: 500 }), order({ status: 'cancelled', totalAmount: 900, paidAt: NOW })], NOW);
  assert.equal(s.week, 0);
  assert.equal(s.weekOrders, 0);
});

test('a cash-on-delivery order counts by the day it was placed, with no fee', () => {
  const s = summariseEarnings([order({ status: 'confirmed', totalAmount: 300, createdAt: NOW })], NOW);
  assert.equal(s.today, 300);
  assert.equal(s.weekFee, 0);
  assert.equal(s.weekReceive, 300);
});

test('"today" is the India day, and the week is the last 7 days', () => {
  const s = summariseEarnings([
    order({ totalAmount: 100, paidAt: '2026-11-28T18:35:00Z' }), // 12:05 am on the 29th in India: today
    order({ totalAmount: 200, paidAt: '2026-11-28T18:25:00Z' }), // 11:55 pm on the 28th in India: yesterday
    order({ totalAmount: 400, paidAt: '2026-11-23T06:00:00Z' }), // 6 days ago: in the week
    order({ totalAmount: 800, paidAt: '2026-11-22T06:00:00Z' }), // 7 days ago: out
  ], NOW);
  assert.equal(s.today, 100);
  assert.equal(s.week, 700);
  assert.equal(s.weekOrders, 3);
});

test('a fee can never exceed the sale or go negative', () => {
  const s = summariseEarnings([order({ totalAmount: 50, platformFeeAmount: 80, paidAt: NOW }), order({ totalAmount: 50, platformFeeAmount: -5, paidAt: NOW })], NOW);
  assert.equal(s.weekFee, 50);
  assert.equal(s.weekReceive, 50);
});
