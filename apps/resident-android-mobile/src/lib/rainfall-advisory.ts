export const HOUR_MS = 3_600_000;
export const MANILA_TIME_ZONE = 'Asia/Manila';
const MANILA_OFFSET_MS = 8 * HOUR_MS;

type AdvisoryLevel = 0 | 1 | 2 | 3;
type RainfallSample = { hour: number; r1: number; f3: number };
export type RainfallReading = RainfallSample & { level: AdvisoryLevel; lowerStreak: boolean };

function record(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : undefined;
}

export function completedRainfallHour(now: number): number {
  return Math.floor(now / HOUR_MS) * HOUR_MS;
}

export function parseRainfallSample(payload: unknown, hour: number): RainfallSample | null {
  const body = record(payload);
  if (body?.timezone !== MANILA_TIME_ZONE || body.utc_offset_seconds !== MANILA_OFFSET_MS / 1000 ||
    record(body.hourly_units)?.precipitation !== 'mm') return null;

  const hourly = record(body.hourly);
  const times: unknown = hourly?.time;
  const amounts: unknown = hourly?.precipitation;
  if (!Array.isArray(times) || !Array.isArray(amounts) || times.length !== amounts.length) return null;

  const values = new Map<number, number>();
  let previousTime = -Infinity;
  for (const [index, time] of times.entries()) {
    if (typeof time !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:00$/.test(time)) return null;
    const local = Date.parse(`${time}Z`);
    if (!Number.isFinite(local) || new Date(local).toISOString().slice(0, 16) !== time || local <= previousTime) return null;
    previousTime = local;
    const amount: unknown = amounts[index];
    if (typeof amount === 'number' && Number.isFinite(amount) && amount >= 0) {
      values.set(local - MANILA_OFFSET_MS, amount);
    }
  }

  const r1 = values.get(hour);
  const first = values.get(hour + HOUR_MS);
  const second = values.get(hour + 2 * HOUR_MS);
  const third = values.get(hour + 3 * HOUR_MS);
  if (r1 === undefined || first === undefined || second === undefined || third === undefined) return null;
  return { hour, r1, f3: Math.max(first, second, third) };
}

export function advanceRainfallReading(
  previous: RainfallReading | null,
  hour: number,
  sample: RainfallSample | null,
): RainfallReading | null {
  if (previous && hour <= previous.hour) return previous;
  if (!sample) return previous?.lowerStreak ? { ...previous, lowerStreak: false } : previous;
  const peak = Math.max(sample.r1, sample.f3);
  const level = peak >= 30 ? 3 : peak >= 15 ? 2 : peak >= 7.5 ? 1 : 0;
  if (!previous || level >= previous.level) return { ...sample, level, lowerStreak: false };
  if (previous.lowerStreak && hour === previous.hour + HOUR_MS) {
    const lowerLevel = previous.level === 3 ? 2 : previous.level === 2 ? 1 : 0;
    return { ...sample, level: lowerLevel, lowerStreak: false };
  }
  return { ...sample, level: previous.level, lowerStreak: true };
}

export function isRainfallStale(reading: RainfallReading, now: number): boolean {
  return now > reading.hour + 3 * HOUR_MS;
}
