import { endSession, getTokens, restoreSession, startSession } from '@/auth/session';
import type { Session } from '@/api/types';
import { API_URL } from '@/config';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}

export const apiGet = <T>(path: string) => request<T>('GET', path);
export const apiPost = <T>(path: string, body: object) => request<T>('POST', path, body);
export const apiPatch = <T>(path: string, body: object) => request<T>('PATCH', path, body);
export const apiDelete = <T>(path: string, body?: object) => request<T>('DELETE', path, body);

// GET /up answers with an HTML page, so only the status code matters.
export async function checkHealth(): Promise<true> {
  const response = await send('GET', '/up');
  if (!response.ok) throw new ApiError(response.status, `La API respondió ${response.status}`);
  return true;
}

const SESSION_ENDED = 'Tu sesión terminó. Volvé a iniciar sesión.';

const MESSAGES: Record<string, string> = {
  invalid_credentials: 'Email o contraseña incorrectos',
};

async function request<T>(method: string, path: string, body?: object): Promise<T> {
  const sentToken = getTokens()?.accessToken != null;
  let response = await send(method, path, body);

  // A failed login is also a 401: only a request that carried the access token can end the session.
  if (sentToken && response.status === 401) {
    const error = await readError(response);
    if (error?.code !== 'expired_token' || !(await refreshTokens())) {
      await endSession();
      throw new ApiError(401, SESSION_ENDED, error?.code);
    }
    response = await send(method, path, body);
  }

  if (!response.ok) {
    const error = await readError(response);
    throw new ApiError(response.status, errorMessage(response.status, error), error?.code);
  }

  if (response.status === 204) return undefined as T;
  return response.json();
}

// Several requests can expire at once: they all wait for the same refresh. Two refreshes with the
// same token would look like a stolen token to the API, which then revokes every session.
let refreshing: Promise<boolean> | null = null;

function refreshTokens(): Promise<boolean> {
  refreshing ??= doRefresh().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function doRefresh(): Promise<boolean> {
  // Another web tab may have rotated the tokens already: refreshing with the old one would look like
  // reuse to the API. Re-reading storage picks up that tab's pair.
  if (!(await restoreSession())) return false;
  const refreshToken = getTokens()!.refreshToken;

  const response = await send('POST', '/session/refresh', { refresh_token: refreshToken });
  // Only a 401 means the refresh token is dead. A server error keeps the session.
  if (response.status === 401) return false;
  if (!response.ok) throw new ApiError(response.status, `La API respondió ${response.status}`);

  await startSession((await response.json()) as Session);
  return true;
}

async function send(method: string, path: string, body?: object): Promise<Response> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  const accessToken = getTokens()?.accessToken;
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  if (body) headers['Content-Type'] = 'application/json';

  try {
    return await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, `No se pudo conectar con ${API_URL}. ¿Está corriendo el backend?`);
  }
}

type ErrorBody = { code?: string; message?: string; details?: Record<string, unknown> };

async function readError(response: Response): Promise<ErrorBody | undefined> {
  const json = await response.json().catch(() => null);
  return json?.error;
}

function errorMessage(status: number, error?: ErrorBody) {
  if (error?.code === 'validation_failed' && error.details) {
    return Object.entries(error.details)
      .map(([field, messages]) => `${field}: ${([] as unknown[]).concat(messages).join(', ')}`)
      .join('\n');
  }
  if (error?.code && MESSAGES[error.code]) return MESSAGES[error.code];
  if (error?.message) return error.message;
  return `Error ${status}`;
}
