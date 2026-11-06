import Constants from 'expo-constants';

export function getApiUrl() {
  // Optional manual override, for if we deploy later
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL;

  // In Expo Go, hostUri is "<mac-ip>:8081". Reuse that IP with the backend's port.
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  return `http://${host}:3000`;
}