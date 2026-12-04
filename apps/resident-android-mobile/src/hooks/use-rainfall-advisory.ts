import { useEffect, useState, useSyncExternalStore } from 'react';

import {
  advanceRainfallReading,
  completedRainfallHour,
  HOUR_MS,
  isRainfallStale,
  parseRainfallSample,
  type RainfallReading,
} from '@/lib/rainfall-advisory';
import { RefreshResource } from '@/lib/refresh-resource';

function feedUrl(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.username || url.password) return null;
    if (url.protocol === 'https:' ||
      (__DEV__ && url.protocol === 'http:' && url.hostname === '127.0.0.1')) return url.href;
  } catch {
    return null;
  }
  return null;
}

const endpoint = feedUrl(process.env.EXPO_PUBLIC_RAINFALL_ADVISORY_URL);
type Update = { hour: number; reading: RainfallReading | null; unavailable: boolean };
const resource = new RefreshResource<Update>('ampid-i-rainfall', async signal => {
  const hour = completedRainfallHour(Date.now());
  let reading = null;
  try {
    if (endpoint) {
      const result = await fetch(endpoint, { signal, credentials: 'omit', headers: { 'Cache-Control': 'no-cache' } });
      if (result.ok && hour === completedRainfallHour(Date.now())) {
        const payload: unknown = await result.json();
        if (hour === completedRainfallHour(Date.now())) {
          reading = advanceRainfallReading(null, hour, parseRainfallSample(payload, hour));
        }
      }
    }
  } catch {
    // Preserve the last accepted sample when transport or JSON decoding fails.
  }
  return { hour, reading, unavailable: reading === null };
}, 'Rainfall update unavailable.', (previous, next) => ({
  ...next,
  reading: advanceRainfallReading(previous?.reading ?? null, next.hour, next.reading),
}), 8_000);

export function useRainfallAdvisory(active: boolean) {
  const { data, error, fetching } = useSyncExternalStore(resource.subscribe, resource.getSnapshot, resource.getSnapshot);
  const reading = data?.reading ?? null;
  const sampleHour = reading?.hour;
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (!active || !endpoint) return;
    resource.activate();
    let timer: ReturnType<typeof setTimeout>;
    function schedule() {
      const time = Date.now();
      timer = setTimeout(() => {
        void resource.invalidate();
        schedule();
      }, completedRainfallHour(time) + HOUR_MS - time);
    }
    if (resource.getSnapshot().data?.hour !== completedRainfallHour(Date.now())) void resource.refresh();
    schedule();
    return () => {
      clearTimeout(timer);
      resource.cancel();
    };
  }, [active]);

  useEffect(() => {
    if (!active || sampleHour === undefined) return;
    const time = Date.now();
    const timer = setTimeout(() => setNow(Date.now()), Math.max(0, sampleHour + 3 * HOUR_MS + 1 - time));
    if (time <= sampleHour + 3 * HOUR_MS) setNow(time);
    return () => clearTimeout(timer);
  }, [active, sampleHour]);

  return {
    configured: endpoint !== null,
    loading: active && endpoint !== null && (fetching || (!data && !error)),
    failed: Boolean(error || data?.unavailable),
    reading,
    stale: reading !== null && isRainfallStale(reading, now),
    refresh: resource.refresh,
  };
}
