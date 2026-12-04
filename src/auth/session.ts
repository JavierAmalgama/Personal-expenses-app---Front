import type { Session } from '@/api/types';
import { clearTokens, loadTokens, saveTokens, type Tokens } from '@/auth/tokenStore';

let tokens: Tokens | null = null;
const listeners = new Set<(loggedIn: boolean) => void>();

export async function restoreSession(): Promise<boolean> {
  tokens = await loadTokens();
  return tokens != null;
}

export const getTokens = () => tokens;

export async function startSession(session: Session) {
  tokens = { accessToken: session.access_token, refreshToken: session.refresh_token };
  await saveTokens(tokens);
  notify();
}

export async function endSession() {
  tokens = null;
  await clearTokens();
  notify();
}

export function onSessionChange(listener: (loggedIn: boolean) => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notify() {
  listeners.forEach((listener) => listener(tokens != null));
}
