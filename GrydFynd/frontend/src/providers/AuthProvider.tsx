'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { UserSummary } from '@/types/auth';
import { setAccessToken } from '@/lib/api/client';
import { loginApi, registerApi, refreshApi, logoutApi } from '@/lib/api/auth';
import { getCurrentUserApi } from '@/lib/api/users';

interface AuthContextType {
  user: UserSummary | null;
  accessToken: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (fullName: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSummary | null>(null);
  const [accessToken, setAccessTokenState] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Silent refresh on mount to restore session from HttpOnly cookie
  useEffect(() => {
    let isMounted = true;

    async function initAuth() {
      try {
        const res = await refreshApi();
        if (isMounted) {
          if (res.ok && res.data) {
            setAccessToken(res.data.accessToken);
            setAccessTokenState(res.data.accessToken);
            setUser(res.data.user);
          } else {
            setAccessToken(null);
            setAccessTokenState(null);
            setUser(null);
          }
        }
      } catch {
        if (isMounted) {
          setAccessToken(null);
          setAccessTokenState(null);
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    initAuth();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const res = await loginApi({ email, password });
      if (res.ok && res.data) {
        setAccessToken(res.data.accessToken);
        setAccessTokenState(res.data.accessToken);
        setUser(res.data.user);
        return { success: true };
      } else {
        return { success: false, error: res.ok ? undefined : res.error };
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  const register = useCallback(async (fullName: string, email: string, password: string) => {
    setIsLoading(true);
    try {
      const res = await registerApi({ fullName, email, password });
      if (res.ok) {
        // Automatically attempt login right after registration
        const loginRes = await loginApi({ email, password });
        if (loginRes.ok && loginRes.data) {
          setAccessToken(loginRes.data.accessToken);
          setAccessTokenState(loginRes.data.accessToken);
          setUser(loginRes.data.user);
        }
        return { success: true };
      } else {
        return { success: false, error: res.error };
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setIsLoading(true);
    try {
      await logoutApi();
    } catch {
      // Continue client cleanup even if API fails
    } finally {
      setAccessToken(null);
      setAccessTokenState(null);
      setUser(null);
      setIsLoading(false);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    try {
      const res = await getCurrentUserApi();
      if (res.ok && res.data) {
        setUser(res.data);
      }
    } catch {
      // Ignore
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        isLoading,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
}
