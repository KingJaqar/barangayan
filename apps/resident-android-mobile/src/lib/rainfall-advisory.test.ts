import { describe, expect, it } from 'vitest';

import {
  advanceRainfallReading,
  completedRainfallHour,
  HOUR_MS,
  isRainfallStale,
  parseRainfallSample,
  type RainfallReading,
} from './rainfall-advisory';

const hour = Date.UTC(2026, 11, 4, 15);
const times = ['2026-12-04T22:00', '2026-12-04T23:00', '2026-12-05T00:00', '2026-12-05T01:00', '2026-12-05T02:00'];
function response(amounts: unknown[] = [90, 2, 4, 20, 8], time = times) {
  return { timezone: 'Asia/Manila', utc_offset_seconds: 28_800, hourly_units: { precipitation: 'mm' },
    hourly: { time, precipitation: amounts } };
}

function evaluate(previous: RainfallReading | null, offset: number, r1: number, f3 = 0) {
  const slot = hour + offset * HOUR_MS;
  return advanceRainfallReading(previous, slot, { hour: slot, r1, f3 });
}

describe('Ampid I rainfall advisory', () => {
  it('uses the exact completed-hour endpoint and the maximum of its three successors across midnight', () => {
    expect(completedRainfallHour(hour + HOUR_MS - 1)).toBe(hour);
    expect(completedRainfallHour(hour)).toBe(hour);
    expect(parseRainfallSample(response(), hour)).toEqual({ hour, r1: 2, f3: 20 });
    expect(parseRainfallSample(response([90, 0, 0, 0, 0]), hour)).toEqual({ hour, r1: 0, f3: 0 });
    expect(parseRainfallSample(response(), hour + HOUR_MS)).toBeNull();
  });

  it.each([null, -1, Infinity, NaN, '7.5', undefined])('rejects an invalid amount (%s) in each required position', amount => {
    expect(parseRainfallSample(response([90, amount, 4, 20, 8]), hour)).toBeNull();
    expect(parseRainfallSample(response([90, 2, amount, 20, 8]), hour)).toBeNull();
    expect(parseRainfallSample(response([90, 2, 4, amount, 8]), hour)).toBeNull();
    expect(parseRainfallSample(response([90, 2, 4, 20, amount]), hour)).toBeNull();
  });

  it('rejects missing slots, duplicate or non-hourly timestamps, bad calendars, units and timezone', () => {
    expect(parseRainfallSample(null, hour)).toBeNull();
    expect(parseRainfallSample(response([90, 2, 4, 20]), hour)).toBeNull();
    expect(parseRainfallSample(response([90, 2, 20, 8], [times[0], times[1], times[3], times[4]]), hour)).toBeNull();
    expect(parseRainfallSample(response(undefined, [times[0], times[0], ...times.slice(2)]), hour)).toBeNull();
    expect(parseRainfallSample(response(undefined, [times[0], '2026-12-04T23:30', ...times.slice(2)]), hour)).toBeNull();
    expect(parseRainfallSample(response(undefined, ['2026-11-31T22:00', ...times.slice(1)]), hour)).toBeNull();
    expect(parseRainfallSample({ ...response(), timezone: 'UTC' }, hour)).toBeNull();
    expect(parseRainfallSample({ ...response(), hourly_units: { precipitation: 'inch' } }, hour)).toBeNull();
  });

  it.each([[0, 0], [7.499, 0], [7.5, 1], [14.999, 1], [15, 2], [29.999, 2], [30, 3], [35, 3]])(
    'uses the highest threshold for %s mm in either time window',
    (amount, level) => {
      expect(evaluate(null, 0, amount)?.level).toBe(level);
      expect(evaluate(null, 0, 0, amount)?.level).toBe(level);
    },
  );

  it('escalates immediately and requires a fresh pair of lower slots for each one-level drop', () => {
    const low = evaluate(null, -1, 5);
    const high = evaluate(low, 0, 2, 35);
    const firstLower = evaluate(high, 1, 5);
    const nextLevel = evaluate(firstLower, 2, 0);
    expect(high?.level).toBe(3);
    expect(firstLower?.level).toBe(3);
    expect(nextLevel?.level).toBe(2);
    const nextFirst = evaluate(nextLevel, 3, 0);
    expect(nextFirst?.level).toBe(2);
    expect(evaluate(nextFirst, 4, 0)?.level).toBe(1);
    expect(evaluate(evaluate(firstLower, 2, 30), 3, 0)?.level).toBe(3);
  });

  it('ignores repeats and older samples and breaks the streak on invalid or skipped hours', () => {
    const high = evaluate(null, 0, 35);
    const firstLower = evaluate(high, 1, 5);
    expect(evaluate(firstLower, 0, 0)).toBe(firstLower);
    expect(evaluate(firstLower, 1, 35)).toBe(firstLower);
    expect(evaluate(firstLower, 2, 0)?.level).toBe(2);
    const failed = advanceRainfallReading(firstLower, hour + 2 * HOUR_MS, null);
    expect(failed).toMatchObject({ hour: hour + HOUR_MS, level: 3, lowerStreak: false });
    expect(evaluate(failed, 2, 0)?.level).toBe(3);
    expect(evaluate(firstLower, 3, 0)?.level).toBe(3);
    expect(advanceRainfallReading(null, hour, null)).toBeNull();
  });

  it('marks a retained reading stale strictly after three hours', () => {
    const reading = evaluate(null, 0, 30);
    if (!reading) throw new Error('Expected a reading');
    expect(isRainfallStale(reading, hour + 3 * HOUR_MS)).toBe(false);
    expect(isRainfallStale(reading, hour + 3 * HOUR_MS + 1)).toBe(true);
  });
});
