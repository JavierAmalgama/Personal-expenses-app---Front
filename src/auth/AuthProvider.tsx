import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { onSessionChange, restoreSession } from '@/auth/session';

type AuthState = { ready: boolean; loggedIn: boolean };

const AuthContext = createContext<AuthState>({ ready: false, loggedIn: false });

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ ready: false, loggedIn: false });

  useEffect(() => {
    const unsubscribe = onSessionChange((loggedIn) => setState({ ready: true, loggedIn }));
    restoreSession()
      .catch(() => false)
      .then((loggedIn) => setState({ ready: true, loggedIn }));
    return unsubscribe;
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}
