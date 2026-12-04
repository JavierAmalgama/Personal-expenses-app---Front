import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export type Tokens = { accessToken: string; refreshToken: string };

const ACCESS_KEY = 'libreta.access_token';
const REFRESH_KEY = 'libreta.refresh_token';

// SecureStore (Keychain / Keystore) has no web implementation. On web the tokens fall back to
// localStorage, which any script on the page can read: an XSS there steals the session.
const storage =
  Platform.OS === 'web'
    ? {
        get: async (key: string) => globalThis.localStorage?.getItem(key) ?? null,
        set: async (key: string, value: string) => globalThis.localStorage?.setItem(key, value),
        remove: async (key: string) => globalThis.localStorage?.removeItem(key),
      }
    : {
        get: (key: string) => SecureStore.getItemAsync(key),
        set: (key: string, value: string) =>
          SecureStore.setItemAsync(key, value, { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK }),
        remove: (key: string) => SecureStore.deleteItemAsync(key),
      };

export async function loadTokens(): Promise<Tokens | null> {
  const [accessToken, refreshToken] = await Promise.all([storage.get(ACCESS_KEY), storage.get(REFRESH_KEY)]);
  return accessToken && refreshToken ? { accessToken, refreshToken } : null;
}

export async function saveTokens(tokens: Tokens) {
  await Promise.all([storage.set(ACCESS_KEY, tokens.accessToken), storage.set(REFRESH_KEY, tokens.refreshToken)]);
}

export async function clearTokens() {
  await Promise.all([storage.remove(ACCESS_KEY), storage.remove(REFRESH_KEY)]);
}
