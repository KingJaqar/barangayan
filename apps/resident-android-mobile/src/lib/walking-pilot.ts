import Constants from 'expo-constants';

const pilotPackage = Constants.expoConfig?.android?.package === 'com.barangayan.resident.walkingpilot';
export const walkingPilot = process.env.EXPO_PUBLIC_WALKING_PILOT === '1';
const modeDigest: unknown = Constants.expoConfig?.extra?.modePilotDigest;
export const modePilotDigest = typeof modeDigest === 'string' ? modeDigest : null;

if (pilotPackage !== walkingPilot || (modeDigest !== undefined && (!walkingPilot || modePilotDigest === null ||
    !/^[a-f0-9]{64}$/.test(modePilotDigest))) || (walkingPilot &&
    (process.env.EXPO_PUBLIC_SUPABASE_URL !== 'http://127.0.0.1:55431' || !process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY))) {
  throw new Error('Walking pilot configuration is incomplete. Rebuild with the isolated local gateway.');
}
