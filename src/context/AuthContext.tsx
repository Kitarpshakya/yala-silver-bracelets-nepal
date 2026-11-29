// Admin auth state, shared app-wide. The password itself is verified server-side
// (/api/login) and then kept in sessionStorage; it doubles as the API write key
// sent on the `x-admin-key` header for every catalog/image write.
import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import { login as loginApi } from '../lib/api';
import type { LoginResult } from '../lib/api';

interface AuthValue {
  authed: boolean;
  adminKey: () => string;
  login: (password: string) => Promise<LoginResult>;
  logout: () => void;
}

const AuthContext = createContext<AuthValue | null>(null);

const readSession = (key: string) => {
  try { return sessionStorage.getItem(key) || ''; } catch (e) { return ''; }
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authed, setAuthed] = useState(() => readSession('sbn-admin-auth') === '1');

  const adminKey = () => readSession('sbn-admin-key');

  async function login(password: string) {
    const result = await loginApi(password);
    if (result.ok) {
      try {
        sessionStorage.setItem('sbn-admin-auth', '1');
        sessionStorage.setItem('sbn-admin-key', password);
      } catch (e) {}
      setAuthed(true);
    }
    return result;
  }

  function logout() {
    try {
      sessionStorage.removeItem('sbn-admin-auth');
      sessionStorage.removeItem('sbn-admin-key');
    } catch (e) {}
    setAuthed(false);
  }

  return <AuthContext.Provider value={{ authed, adminKey, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>');
  return ctx;
}
