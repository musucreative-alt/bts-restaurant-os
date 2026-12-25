import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { login, register, me, getToken } from '../api';

type User = {
  id: string;
  email: string;
  name: string;
  role: 'customer' | 'staff' | 'delivery_partner' | 'admin';
  branchId: string | null;
};

type AuthCtx = {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (body: any) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setTokenState] = useState<string | null>(getToken());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      me(token).then(setUser).catch(() => setTokenState(null));
    }
    setLoading(false);
  }, [token]);

  const doLogin = async (email: string, password: string) => {
    const res = await login(email, password);
    setTokenState(res.accessToken);
    setUser(res.user);
  };

  const doRegister = async (body: any) => {
    const res = await register(body);
    setTokenState(res.accessToken);
    setUser(res.user);
  };

  const doLogout = () => {
    setTokenState(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login: doLogin, register: doRegister, logout: doLogout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
