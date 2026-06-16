import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { login as apiLogin, logout as apiLogout, fetchSession } from './api';
import { SessionData } from './types';

const SESSION_KEY = 'natureal_session_token';

interface AuthContextValue {
  session: SessionData | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<SessionData>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<SessionData | null>(null);
  const [loading, setLoading] = useState(true);

  // Restore session from localStorage on app load
  useEffect(() => {
    const stored = localStorage.getItem(SESSION_KEY);
    if (!stored) {
      setLoading(false);
      return;
    }
    fetchSession(stored)
      .then((data) => setSession(data))
      .catch(() => localStorage.removeItem(SESSION_KEY))
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string): Promise<SessionData> => {
    const result = await apiLogin(email, password);
    localStorage.setItem(SESSION_KEY, result.token);
    setSession(result);
    return result;
  };

  const logout = async () => {
    if (!session) return;
    await apiLogout(session.token).catch(() => null);
    localStorage.removeItem(SESSION_KEY);
    setSession(null);
  };

  const value = useMemo(
    () => ({ session, loading, login, logout }),
    [session, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
