import { Platform } from 'react-native';
import Constants from 'expo-constants';

function getExpoHost() {
  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.manifest2?.extra?.expoClient?.hostUri ||
    Constants.manifest?.debuggerHost ||
    '';

  return hostUri.split(':')[0] || '';
}

function normalizeMobileHost(url, mobileHost) {
  const normalized = String(url || '').trim().replace(/\/$/, '');
  if (!normalized) return normalized;
  if (Platform.OS === 'web' || !mobileHost) return normalized;

  return normalized.replace(
    /^(https?:\/\/)(localhost|127\.0\.0\.1)(?=[:/]|$)/i,
    `$1${mobileHost}`
  );
}

function resolveBaseUrl() {
  const mobileHost = getExpoHost();
  const envUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (envUrl) {
    return normalizeMobileHost(envUrl, mobileHost);
  }

  if (Platform.OS === 'web') {
    return 'http://localhost:3000/api';
  }

  if (mobileHost) {
    return `http://${mobileHost}:3000/api`;
  }

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:3000/api';
  }

  return 'http://localhost:3000/api';
}

export const API_BASE_URL = resolveBaseUrl();
