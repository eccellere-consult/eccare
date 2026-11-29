import test from 'node:test';
import assert from 'node:assert/strict';
import { elderStatus, countMissed } from './elder-status.ts';

const NOW = Date.parse('2026-11-29T12:00:00Z');
const ago = (min) => new Date(NOW - min * 60_000).toISOString();

test('nothing wrong is all clear', () => {
  assert.equal(elderStatus([], [], NOW).kind, 'all_clear');
  assert.equal(elderStatus([], [{ status: 'taken', scheduledAt: ago(300) }], NOW).kind, 'all_clear');
});

test('an unanswered SOS is the top alert, even beside a handled one', () => {
  const s = elderStatus([{ id: 'b', status: 'acknowledged', createdAt: ago(5) }, { id: 'a', status: 'triggered', createdAt: ago(30) }], [], NOW);
  assert.equal(s.kind, 'sos_open');
  assert.equal(s.sos.id, 'a');
});

test('an SOS someone is handling is a watch, not an alert', () => {
  const s = elderStatus([{ id: 'a', status: 'acknowledged', createdAt: ago(30) }], [], NOW);
  assert.equal(s.kind, 'sos_handled');
  assert.equal(s.level, 'watch');
});

test('a resolved or day-old SOS no longer shows', () => {
  assert.equal(elderStatus([{ id: 'a', status: 'resolved', createdAt: ago(10) }], [], NOW).kind, 'all_clear');
  assert.equal(elderStatus([{ id: 'a', status: 'triggered', createdAt: ago(25 * 60) }], [], NOW).kind, 'all_clear');
});

test('missed medicines are never all clear', () => {
  const rem = [
    { status: 'missed', scheduledAt: ago(200) },
    { status: 'pending', scheduledAt: ago(90) }, // overdue by more than an hour
    { status: 'pending', scheduledAt: ago(20) }, // still in time
    { status: 'pending', scheduledAt: ago(-120) }, // later today
    { status: 'taken', scheduledAt: ago(240) },
  ];
  assert.equal(countMissed(rem, NOW), 2);
  const s = elderStatus([], rem, NOW);
  assert.equal(s.kind, 'medicines_missed');
  assert.equal(s.missed, 2);
});
