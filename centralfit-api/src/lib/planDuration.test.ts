import assert from 'node:assert/strict';
import test from 'node:test';
import { calculatePlanEndDate, parsePlanStartDate } from './planDuration';

function endDateFor(startText: string, value: number, unit: 'days' | 'months' | 'years'): Date {
  const start = parsePlanStartDate(startText);
  assert.ok(start);
  return calculatePlanEndDate(start, value, unit);
}

test('one calendar month clamps January 31 to the last day of February', () => {
  assert.equal(endDateFor('2026-01-31', 1, 'months').toISOString(), '2026-03-01T03:59:59.999Z');
});

test('one calendar month preserves the same day when it exists', () => {
  assert.equal(endDateFor('2026-01-15', 1, 'months').toISOString(), '2026-02-16T03:59:59.999Z');
});

test('one calendar year clamps a leap-day start to February 28', () => {
  assert.equal(endDateFor('2024-02-29', 1, 'years').toISOString(), '2025-03-01T03:59:59.999Z');
});

test('day durations count the start date as the first valid day', () => {
  assert.equal(endDateFor('2026-01-01', 30, 'days').toISOString(), '2026-01-31T03:59:59.999Z');
});

test('invalid calendar start dates are rejected', () => {
  assert.equal(parsePlanStartDate('2026-02-31'), null);
});
