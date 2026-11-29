import test from 'node:test';
import assert from 'node:assert/strict';
import { paidPeriodEnd } from './plan-period.ts';

const DAY = 24 * 60 * 60 * 1000;
const now = new Date('2026-12-01T06:00:00Z');
const inDays = (n) => new Date(now.getTime() + n * DAY);

test('paying during the trial keeps the remaining trial days', () => {
  const end = paidPeriodEnd(now, { status: 'trialing', trialEndsAt: inDays(9), currentPeriodEnd: null }, 30 * DAY);
  assert.equal(end.getTime(), inDays(39).getTime());
});

test('paying after the trial ended starts from today', () => {
  const end = paidPeriodEnd(now, { status: 'trialing', trialEndsAt: inDays(-3), currentPeriodEnd: null }, 30 * DAY);
  assert.equal(end.getTime(), inDays(30).getTime());
});

test('a paid period still running is extended, not replaced', () => {
  const end = paidPeriodEnd(now, { status: 'active', trialEndsAt: inDays(-40), currentPeriodEnd: inDays(5) }, 365 * DAY);
  assert.equal(end.getTime(), inDays(370).getTime());
});

test('an old trial date on an expired paid plan is ignored', () => {
  const end = paidPeriodEnd(now, { status: 'expired', trialEndsAt: inDays(20), currentPeriodEnd: inDays(-2) }, 30 * DAY);
  assert.equal(end.getTime(), inDays(30).getTime());
});
