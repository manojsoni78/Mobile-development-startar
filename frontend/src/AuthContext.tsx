import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiGet, apiPost, clearToken, setToken, User } from './api';

interface AuthCtx {
  user: User | null;
  loading: boolean;
  exchangeSession: (sessionId: string) => Promise<User>;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}

const Ctx = createContext<AuthCtx>({} as any);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const u = await apiGet('/auth/me');
      setUser(u);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const exchangeSession = async (sessionId: string) => {
    const res = await apiPost('/auth/session', { session_id: sessionId });
    await setToken(res.session_token);
    setUser(res.user);
    return res.user as User;
  };

  const logout = async () => {
    try {
      await apiPost('/auth/logout');
    } catch {}
    await clearToken();
    setUser(null);
  };

  return (
    <Ctx.Provider value={{ user, loading, exchangeSession, refresh, logout }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
