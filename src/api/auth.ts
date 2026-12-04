import { apiDelete, apiPost } from '@/api/client';
import type { Session } from '@/api/types';
import { endSession, getTokens, startSession } from '@/auth/session';

export async function login(email: string, password: string) {
  await startSession(await apiPost<Session>('/session', { email, password }));
}

// Offline or not, the local session ends: otherwise the user can't log out without a connection.
export async function logout() {
  const refreshToken = getTokens()?.refreshToken;
  if (refreshToken) await apiDelete<void>('/session', { refresh_token: refreshToken }).catch(() => {});
  await endSession();
}
