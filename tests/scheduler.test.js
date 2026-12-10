import test from 'node:test';
import assert from 'node:assert/strict';
import { getDueCards, isCardDue, scheduleCardReview } from '../src/scheduler.js';

const now = 1_800_000_000_000;

test('new cards are due immediately', () => {
  assert.equal(isCardDue({id:'a'}, now), true);
});

test('scheduled cards are not due before their due time', () => {
  assert.equal(isCardDue({id:'a', dueAt:now + 1000}, now), false);
  assert.equal(isCardDue({id:'b', dueAt:now - 1000}, now), true);
});

test('known cards are excluded from due reviews', () => {
  assert.deepEqual(getDueCards([{id:'a',known:true},{id:'b'}], now).map(x=>x.id), ['b']);
});

test('Again schedules a short retry and counts a lapse', () => {
  const next = scheduleCardReview({intervalDays:3,repetitions:2,lapses:0,reviewCount:4}, 'again', now);
  assert.equal(next.dueAt, now + 600_000);
  assert.equal(next.intervalDays, 0);
  assert.equal(next.repetitions, 0);
  assert.equal(next.lapses, 1);
});

test('Good grows intervals from one to three days', () => {
  const first = scheduleCardReview({intervalDays:0,repetitions:0}, 'good', now);
  const second = scheduleCardReview({...first}, 'good', now);
  assert.equal(first.intervalDays, 1);
  assert.equal(second.intervalDays, 3);
});

test('Easy creates a longer first interval', () => {
  const next = scheduleCardReview({}, 'easy', now);
  assert.equal(next.intervalDays, 4);
  assert.equal(next.dueAt, now + 4 * 86_400_000);
});
