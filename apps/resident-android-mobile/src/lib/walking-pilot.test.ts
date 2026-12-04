import { afterEach, describe, expect, it, vi } from 'vitest';

const config = vi.hoisted(() => ({ android: { package: 'com.barangayan.resident' }, extra: {} as { modePilotDigest?: unknown } }));
vi.mock('expo-constants', () => ({ default: { expoConfig: config } }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
  config.android.package = 'com.barangayan.resident';
  config.extra = {};
});

describe('walking pilot startup', () => {
  it('keeps ordinary builds on the normal path', async () => {
    vi.stubEnv('EXPO_PUBLIC_WALKING_PILOT', undefined);
    expect((await import('./walking-pilot')).walkingPilot).toBe(false);
  });

  it('rejects a pilot companion on a normal build', async () => {
    vi.stubEnv('EXPO_PUBLIC_WALKING_PILOT', undefined);
    config.extra.modePilotDigest = 'a'.repeat(64);
    await expect(import('./walking-pilot')).rejects.toThrow('Walking pilot configuration');
  });

  it.each([['a'.repeat(64), true], ['not-a-digest', false], [null, false]] as const)(
    'reads only a valid companion pin inside an isolated pilot (%#)', async (pin, allowed) => {
      config.android.package = 'com.barangayan.resident.walkingpilot';
      config.extra.modePilotDigest = pin;
      vi.stubEnv('EXPO_PUBLIC_WALKING_PILOT', '1');
      vi.stubEnv('EXPO_PUBLIC_SUPABASE_URL', 'http://127.0.0.1:55431');
      vi.stubEnv('EXPO_PUBLIC_SUPABASE_ANON_KEY', 'test-public');
      const startup = import('./walking-pilot');
      if (allowed) expect((await startup).modePilotDigest).toBe(pin);
      else await expect(startup).rejects.toThrow('Walking pilot configuration');
    });

  it.each([
    ['1', 'http://127.0.0.1:55431', 'test-public', true],
    [undefined, 'http://127.0.0.1:55431', 'test-public', false],
    ['1', 'http://127.0.0.1:55431', '', false],
    ['1', undefined, 'test-public', false],
    ['1', 'https://example.invalid', 'test-public', false],
    ['1', 'http://127.0.0.1:55431.example.invalid', 'test-public', false],
  ] as const)('validates the embedded flag, target and key (%#)', async (flag, url, key, allowed) => {
    config.android.package = 'com.barangayan.resident.walkingpilot';
    vi.stubEnv('EXPO_PUBLIC_WALKING_PILOT', flag);
    vi.stubEnv('EXPO_PUBLIC_SUPABASE_URL', url);
    vi.stubEnv('EXPO_PUBLIC_SUPABASE_ANON_KEY', key);
    const startup = import('./walking-pilot');
    if (allowed) expect((await startup).walkingPilot).toBe(true);
    else await expect(startup).rejects.toThrow('Walking pilot configuration');
  });
});
