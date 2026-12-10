import test from 'node:test';
import assert from 'node:assert/strict';
import { parseReminderTime } from '../src/reminder-time.js';

test('parses a valid 24-hour reminder time', () => {
  assert.deepEqual(parseReminderTime('19:05'), { hour: 19, minute: 5 });
});

test('accepts midnight and end-of-day times', () => {
  assert.deepEqual(parseReminderTime('00:00'), { hour: 0, minute: 0 });
  assert.deepEqual(parseReminderTime('23:59'), { hour: 23, minute: 59 });
});

test('rejects invalid reminder times', () => {
  for (const value of ['24:00', '12:60', '9:30', '', null]) {
    assert.throws(() => parseReminderTime(value));
  }
});
