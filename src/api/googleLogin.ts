import * as Crypto from 'expo-crypto';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { apiPost } from '@/api/client';
import type { Session } from '@/api/types';
import { startSession } from '@/auth/session';
import { API_URL } from '@/config';

const ERRORS: Record<string, string> = {
  access_denied: 'Cancelaste el inicio de sesión con Google',
  email_not_verified: 'Google no verificó ese email. Verificalo en tu cuenta de Google o entrá con tu contraseña.',
  csrf_detected: 'El inicio de sesión expiró. Probá de nuevo.',
};

// The verifier never goes in a URL: the code in the redirect is useless without it.
export async function loginWithGoogle() {
  const redirectUri = Linking.createURL('auth/callback');
  const verifier = randomVerifier();
  const challenge = await pkceChallenge(verifier);

  const startUrl =
    `${API_URL}/auth/google_oauth2?` +
    new URLSearchParams({ app_redirect: redirectUri, challenge }).toString();
  const result = await WebBrowser.openAuthSessionAsync(startUrl, redirectUri);
  if (result.type !== 'success') return;

  const params = new URL(result.url).searchParams;
  const error = params.get('error');
  if (error) throw new Error(ERRORS[error] ?? `No se pudo iniciar sesión con Google (${error})`);

  const code = params.get('code');
  if (!code) throw new Error('Google no devolvió un código');
  await startSession(await apiPost<Session>('/session/google', { code, code_verifier: verifier }));
}

function randomVerifier() {
  return Array.from(Crypto.getRandomBytes(32), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

// PKCE S256: base64url(SHA256(verifier)) without padding.
async function pkceChallenge(verifier: string) {
  const base64 = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, {
    encoding: Crypto.CryptoEncoding.BASE64,
  });
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
