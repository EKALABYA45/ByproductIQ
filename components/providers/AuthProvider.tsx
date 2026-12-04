'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import * as authService from '@/src/services/authService';
import type { UserProfile, UserRole } from '@/src/types/domain';

interface AuthContextValue {
  user: UserProfile | null;
  role: UserRole | null;
  ready: boolean;
  login: (params: {
    email: string;
    password: string;
    expectedRole?: UserRole;
  }) => Promise<{ ok: boolean; user?: UserProfile; error?: string }>;
  register: (payload: {
    role: UserRole;
    name: string;
    email: string;
    password: string;
    phone?: string;
    city: string;
    organizationName?: string;
    sellerType?: string;
    buyerType?: string;
    interests?: string[];
  }) => Promise<{ ok: boolean; user?: UserProfile; error?: string }>;
  logout: () => void;
  updateUserProfile: (
    updates: Partial<UserProfile>
  ) => Promise<{ ok: boolean; user?: UserProfile; error?: string }>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    authService.getSessionAsync().then((existing) => {
      if (!cancelled) {
        setUser(existing);
        setReady(true);
      }
    });

    const handleExpired = () => {
      setUser(null);
      setReady(true);
    };
    window.addEventListener('byproductiq:session-expired', handleExpired);

    return () => {
      cancelled = true;
      window.removeEventListener('byproductiq:session-expired', handleExpired);
    };
  }, []);

  const login = useCallback(
    async (params: { email: string; password: string; expectedRole?: UserRole }) => {
      const res = await authService.login(params);
      if (res.ok && res.user) {
        setUser(res.user);
      }
      return res;
    },
    []
  );

  const register = useCallback(
    async (payload: {
      role: UserRole;
      name: string;
      email: string;
      password: string;
      phone?: string;
      city: string;
      organizationName?: string;
      sellerType?: string;
      buyerType?: string;
      interests?: string[];
    }) => {
      const res = await authService.register(payload);
      if (res.ok && res.user) {
        setUser(res.user);
      }
      return res;
    },
    []
  );

  const logout = useCallback(() => {
    authService.logout();
    setUser(null);
  }, []);

  const updateUserProfile = useCallback(
    async (updates: Partial<UserProfile>) => {
      if (!user) return { ok: false, error: 'Not authenticated' };
      const res = await authService.updateProfile(user.id, updates);
      if (res.ok && res.user) {
        setUser(res.user);
      }
      return res;
    },
    [user]
  );

  const value = useMemo(
    () => ({
      user,
      role: user?.role ?? null,
      ready,
      login,
      register,
      logout,
      updateUserProfile,
    }),
    [user, ready, login, register, logout, updateUserProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
