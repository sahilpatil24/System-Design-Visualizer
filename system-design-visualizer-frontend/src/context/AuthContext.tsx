// Holds "who is logged in" for the whole app. Any component can call
// useAuth() (defined at the bottom) to read the current token/username or
// call login/register/logout — no need to pass these down through props
// manually at every level.
//
// The token is also mirrored into localStorage, purely so a page refresh
// doesn't log the user out — the actual source of truth while the app is
// running is this context's React state.

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiFetch } from '../api/client';

interface AuthState {
  token: string;
  username: string;
}

interface AuthContextValue {
  token: string | null;
  username: string | null;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const STORAGE_KEY = 'sdv:auth';

export function AuthProvider({ children }: { children: ReactNode }) {
  // Lazy initializer: only runs once, on first render, to seed state from
  // whatever was saved last time.
  const [auth, setAuth] = useState<AuthState | null>(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthState) : null;
  });

  // Whenever `auth` changes (login, register, logout), keep localStorage
  // in sync with it.
  useEffect(() => {
    if (auth) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [auth]);

  const login = async (username: string, password: string) => {
    const result = await apiFetch<AuthState>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    setAuth(result);
  };

  const register = async (username: string, email: string, password: string) => {
    const result = await apiFetch<AuthState>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password }),
    });
    setAuth(result);
  };

  const logout = () => setAuth(null);

  return (
    <AuthContext.Provider
      value={{
        token: auth?.token ?? null,
        username: auth?.username ?? null,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// The hook every component actually uses. Throwing if it's used outside
// an <AuthProvider> catches a common mistake early with a clear message,
// instead of a confusing "cannot read property of null" later.
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
