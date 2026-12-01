import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { authApi } from '../api/auth';
import { registerUnauthorizedHandler, setAuthToken } from '../api/axios';
import type { User } from '../types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  demoEnabled: boolean;
  capabilitiesLoaded: boolean;
  login: (input: { email: string; password: string }) => Promise<void>;
  register: (input: { name: string; email: string; password: string }) => Promise<void>;
  loginDemo: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [demoEnabled, setDemoEnabled] = useState(false);
  const [capabilitiesLoaded, setCapabilitiesLoaded] = useState(false);

  const logout = useCallback(() => {
    setAuthToken(null);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      setToken(null);
      setUser(null);
    });
    return () => registerUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    let mounted = true;
    authApi
      .capabilities()
      .then((res) => {
        if (mounted) {
          setDemoEnabled(Boolean(res.demoEnabled));
          setCapabilitiesLoaded(true);
        }
      })
      .catch(() => {
        if (mounted) {
          setCapabilitiesLoaded(true);
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  const applySession = useCallback((nextToken: string, nextUser: User) => {
    setAuthToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const login = useCallback(
    async (input: { email: string; password: string }) => {
      const result = await authApi.login(input);
      applySession(result.token, result.user);
    },
    [applySession]
  );

  const register = useCallback(
    async (input: { name: string; email: string; password: string }) => {
      const result = await authApi.register(input);
      applySession(result.token, result.user);
    },
    [applySession]
  );

  const loginDemo = useCallback(async () => {
    const result = await authApi.demo();
    applySession(result.token, result.user);
  }, [applySession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      demoEnabled,
      capabilitiesLoaded,
      login,
      register,
      loginDemo,
      logout,
    }),
    [user, token, demoEnabled, capabilitiesLoaded, login, register, loginDemo, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
