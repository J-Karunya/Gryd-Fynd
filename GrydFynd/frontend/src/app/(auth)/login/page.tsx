'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import {
  getDefaultHomeRoute,
  hasAdminAccess,
  hasFinanceAccess,
  hasOwnerAccess,
  hasPlayerAccess,
  hasStaffAccess,
  PortalMode,
  setActivePortal,
} from '@/lib/auth/roles';
import { validateEmail } from '@/lib/validation/auth';

type LoginPortalChoice = 'PLAYER' | 'PARTNER';

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, logout } = useAuth();

  const initialChoice: LoginPortalChoice =
    searchParams.get('role')?.toLowerCase() === 'owner' ||
    searchParams.get('role')?.toLowerCase() === 'staff'
      ? 'PARTNER'
      : 'PLAYER';

  const [portalChoice, setPortalChoice] = useState<LoginPortalChoice>(initialChoice);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const paramRole = searchParams.get('role')?.toLowerCase();
    if (paramRole === 'owner' || paramRole === 'staff') {
      setPortalChoice('PARTNER');
    } else if (paramRole === 'player') {
      setPortalChoice('PLAYER');
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const nextErrors: { email?: string; password?: string } = {};
    const emailErr = validateEmail(email);
    if (emailErr) nextErrors.email = emailErr;
    if (!password) nextErrors.password = 'Password is required.';

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await login(email.trim().toLowerCase(), password);
      if (result.success && result.user) {
        const loggedUser = result.user;
        const canPartner =
          hasOwnerAccess(loggedUser) ||
          hasStaffAccess(loggedUser) ||
          hasFinanceAccess(loggedUser) ||
          hasAdminAccess(loggedUser);
        const canPlayer = hasPlayerAccess(loggedUser);

        if (portalChoice === 'PARTNER' && !canPartner) {
          await logout();
          setError(
            'This account is registered as a Player. Switch to Player Sign In or create a Turf Owner account.'
          );
          return;
        }

        if (portalChoice === 'PLAYER' && !canPlayer) {
          await logout();
          setError(
            'This account is registered for Turf Owners / Staff. Please switch to Turf Owner & Staff Sign In.'
          );
          return;
        }

        let targetPortal: PortalMode = 'PLAYER';
        if (portalChoice === 'PARTNER') {
          if (hasAdminAccess(loggedUser)) targetPortal = 'ADMIN';
          else if (hasOwnerAccess(loggedUser)) targetPortal = 'OWNER';
          else if (hasStaffAccess(loggedUser)) targetPortal = 'STAFF';
          else if (hasFinanceAccess(loggedUser)) targetPortal = 'FINANCE';
        }
        setActivePortal(targetPortal);

        let target = getDefaultHomeRoute(loggedUser, targetPortal);
        if (typeof window !== 'undefined') {
          const returnUrl = sessionStorage.getItem('returnUrl');
          sessionStorage.removeItem('returnUrl');
          if (returnUrl && returnUrl.startsWith('/') && !returnUrl.startsWith('//')) {
            const isOwnerOrStaffUrl =
              returnUrl.startsWith('/owner') ||
              returnUrl.startsWith('/staff') ||
              returnUrl.startsWith('/admin');
            const isPlayerOnlyUrl =
              returnUrl.startsWith('/bookings') || returnUrl.startsWith('/checkout');

            if (
              (targetPortal === 'PLAYER' && !isOwnerOrStaffUrl) ||
              (targetPortal !== 'PLAYER' && !isPlayerOnlyUrl)
            ) {
              target = returnUrl;
            }
          }
        }
        router.replace(target);
      } else {
        setError(result.error || 'Invalid email or password.');
      }
    } catch {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="mb-4 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-brand-600 transition-colors"
          >
            ← Back to Home
          </Link>
          <span className="text-xs text-slate-400">Account Sign In</span>
        </div>

        <Link href="/" className="flex items-center justify-center gap-2 mb-2">
          <div className="w-9 h-9 bg-brand-600 rounded-xl flex items-center justify-center shadow-sm">
            <span className="text-white font-bold text-base">G</span>
          </div>
          <span className="text-2xl font-bold text-slate-900">
            Gryd<span className="text-brand-600">Fynd</span>
          </span>
        </Link>
        <h1 className="mt-4 text-center text-2xl font-bold tracking-tight text-slate-900">
          Sign in to your account
        </h1>
        <p className="mt-1.5 text-center text-sm text-slate-600">
          New to GrydFynd?{' '}
          <Link
            href={portalChoice === 'PARTNER' ? '/register?role=owner' : '/register'}
            className="font-semibold text-brand-600 hover:text-brand-500"
          >
            Create {portalChoice === 'PARTNER' ? 'a Turf Owner' : 'a Player'} account
          </Link>
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-7 px-5 shadow-sm border border-slate-200 rounded-2xl sm:px-8">
          {/* Portal Selector */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 mb-6">
            <button
              type="button"
              onClick={() => {
                setPortalChoice('PLAYER');
                setError(null);
              }}
              className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                portalChoice === 'PLAYER'
                  ? 'bg-white text-brand-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Player Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setPortalChoice('PARTNER');
                setError(null);
              }}
              className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                portalChoice === 'PARTNER'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Turf Owner &amp; Staff
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-xl bg-red-50 p-3.5 border border-red-200">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit} noValidate>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                Email Address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                }}
                className={`mt-1 block w-full rounded-xl border px-3.5 py-2.5 text-sm shadow-sm focus:outline-none focus:ring-1 ${
                  fieldErrors.email
                    ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
                    : 'border-slate-300 focus:border-brand-500 focus:ring-brand-500'
                }`}
                placeholder={portalChoice === 'PARTNER' ? 'owner@arena.com' : 'name@example.com'}
              />
              {fieldErrors.email && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                }}
                className={`mt-1 block w-full rounded-xl border px-3.5 py-2.5 text-sm shadow-sm focus:outline-none focus:ring-1 ${
                  fieldErrors.password
                    ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
                    : 'border-slate-300 focus:border-brand-500 focus:ring-brand-500'
                }`}
                placeholder="Enter your password"
              />
              {fieldErrors.password && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.password}</p>
              )}
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className={`w-full flex justify-center py-2.5 px-4 border border-transparent rounded-xl shadow-sm text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 transition-colors ${
                  portalChoice === 'PARTNER'
                    ? 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500'
                    : 'bg-brand-600 hover:bg-brand-700 focus:ring-brand-500'
                }`}
              >
                {isSubmitting
                  ? 'Signing in...'
                  : portalChoice === 'PARTNER'
                  ? 'Sign in to Partner Portal'
                  : 'Sign in as Player'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <LoginFormContent />
    </Suspense>
  );
}
