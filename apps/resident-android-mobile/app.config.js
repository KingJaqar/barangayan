// Opt-in identity for local Phase 2 development-device qualification.
// app.json remains the source of the application's normal configuration.
module.exports = ({ config }) => {
  const modePilot = process.env.BARANGAYAN_MODE_PILOT === '1';
  const devBuild = process.env.BARANGAYAN_PHASE2_DEV_BUILD === '1';
  if (modePilot && process.env.EXPO_PUBLIC_WALKING_PILOT !== '1') {
    throw new Error('The mode pilot requires the isolated walking pilot configuration.');
  }
  if (process.env.EXPO_PUBLIC_WALKING_PILOT === '1') {
    if (process.env.EXPO_PUBLIC_SUPABASE_URL !== 'http://127.0.0.1:55431' || !process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY) {
      throw new Error('The walking pilot requires its local gateway and public test key.');
    }
    const pilotDev = modePilot && devBuild;
    return {
      ...config,
      name: pilotDev ? 'Barangayan Mode Pilot Dev' : 'Barangayan Walking Pilot',
      android: {
        ...config.android,
        package: 'com.barangayan.resident.walkingpilot',
        ...(pilotDev && { versionCode: 7 }),
      },
      extra: { ...config.extra, ...(modePilot && {
        modePilotDigest: '4a00451e170f1d311f32a4161d8668e0208c239894b84fdc7d952b6f05778c06',
      }) },
      plugins: [
        ...(config.plugins ?? []),
        './scripts/with-walking-pilot.cjs',
        ...(pilotDev ? [['expo-dev-client', { launchMode: 'most-recent', android: { defaultLaunchURL: 'http://127.0.0.1:8081' } }]] : []),
      ],
    };
  }
  if (!devBuild) return config;
  return {
    ...config,
    android: { ...config.android, package: 'com.barangayan.resident.dev', versionCode: 8 },
    plugins: [...(config.plugins ?? []), ['expo-dev-client', { launchMode: 'most-recent' }]],
  };
};
