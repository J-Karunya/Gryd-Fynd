'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { RoleType } from '@/types/auth';
import { canAccessRoles, getDefaultHomeRoute } from '@/lib/auth/roles';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: RoleType[];
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, isLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const hasAllowedRole = canAccessRoles(user, allowedRoles);

  useEffect(() => {
    if (!isLoading) {
      if (!isAuthenticated) {
        if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
          sessionStorage.setItem('returnUrl', window.location.pathname + window.location.search);
        }
        router.replace('/login');
      } else if (!hasAllowedRole) {
        router.replace(getDefaultHomeRoute(user));
      }
    }
  }, [isLoading, isAuthenticated, user, hasAllowedRole, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm text-gray-500 font-medium">Loading your workspace...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !hasAllowedRole) {
    return null;
  }

  return <>{children}</>;
}
