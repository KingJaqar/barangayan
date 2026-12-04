const { mkdir, writeFile } = require('node:fs/promises');
const path = require('node:path');
const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

module.exports = function withWalkingPilot(config) {
  const manifest = withAndroidManifest(config, mod => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults);
    app.$['android:networkSecurityConfig'] = '@xml/pilot_network';
    return mod;
  });
  return withDangerousMod(manifest, ['android', async mod => {
    const dir = path.join(mod.modRequest.platformProjectRoot, 'app/src/main/res/xml');
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, 'pilot_network.xml'), [
      '<network-security-config>',
      '  <base-config cleartextTrafficPermitted="false"/>',
      '  <domain-config cleartextTrafficPermitted="true"><domain includeSubdomains="false">127.0.0.1</domain></domain-config>',
      '</network-security-config>',
    ].join('\n'));
    return mod;
  }]);
};
