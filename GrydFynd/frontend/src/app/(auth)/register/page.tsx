'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { SignupRoleOption } from '@/providers/AuthProvider';
import { setActivePortal } from '@/lib/auth/roles';
import {
  sanitizePhoneInput,
  validateEmail,
  validateFullName,
  validatePassword,
  validatePhone,
} from '@/lib/validation/auth';

interface FieldErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  password?: string;
  confirmPassword?: string;
}

function RegisterFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { register } = useAuth();

  const initialRole: SignupRoleOption =
    searchParams.get('role')?.toLowerCase() === 'owner' ? 'VENUE_OWNER' : 'CUSTOMER';

  const [accountRole, setAccountRole] = useState<SignupRoleOption>(initialRole);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const paramRole = searchParams.get('role')?.toLowerCase();
    if (paramRole === 'owner') {
      setAccountRole('VENUE_OWNER');
    } else if (paramRole === 'player') {
      setAccountRole('CUSTOMER');
    }
  }, [searchParams]);

  const validateAll = (): boolean => {
    const errors: FieldErrors = {};

    const nameErr = validateFullName(fullName);
    if (nameErr) errors.fullName = nameErr;

    const emailErr = validateEmail(email);
    if (emailErr) errors.email = emailErr;

    const phoneErr = validatePhone(phone, true);
    if (phoneErr) errors.phone = phoneErr;

    const passwordErr = validatePassword(password);
    if (passwordErr) errors.password = passwordErr;

    if (!confirmPassword) {
      errors.confirmPassword = 'Please confirm your password.';
    } else if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validateAll()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await register({
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        phone: phone.trim(),
        accountRole,
      });

      if (result.success) {
        if (accountRole === 'VENUE_OWNER') {
          setActivePortal('OWNER');
          router.replace('/owner/onboarding');
        } else {
          setActivePortal('PLAYER');
          router.replace('/search');
        }
      } else {
        setError(result.error || 'Registration failed. Please review your details.');
      }
    } catch {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const clearFieldError = (field: keyof FieldErrors) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-lg">
        <div className="mb-4 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-brand-600 transition-colors"
          >
            ← Back to Home
          </Link>
          <span className="text-xs text-slate-400">New Account</span>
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
          Create your GrydFynd account
        </h1>
        <p className="mt-1.5 text-center text-sm text-slate-600">
          Choose your role to unlock the right workspace. Already registered?{' '}
          <Link
            href={accountRole === 'VENUE_OWNER' ? '/login?role=owner' : '/login'}
            className="font-semibold text-brand-600 hover:text-brand-500"
          >
            Sign in
          </Link>
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-lg">
        <div className="bg-white py-7 px-5 shadow-sm border border-slate-200 rounded-2xl sm:px-8">
          {/* Role Selection */}
          <div className="mb-6">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
              I am registering as
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setAccountRole('CUSTOMER')}
                className={`text-left p-3.5 rounded-xl border-2 transition-all ${
                  accountRole === 'CUSTOMER'
                    ? 'border-brand-600 bg-brand-50/70 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900">Player</span>
                  <span
                    className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                      accountRole === 'CUSTOMER'
                        ? 'border-brand-600 bg-brand-600'
                        : 'border-slate-300'
                    }`}
                  >
                    {accountRole === 'CUSTOMER' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  Discover turfs, check live slots, and manage your bookings.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setAccountRole('VENUE_OWNER')}
                className={`text-left p-3.5 rounded-xl border-2 transition-all ${
                  accountRole === 'VENUE_OWNER'
                    ? 'border-blue-600 bg-blue-50/70 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900">Turf Owner</span>
                  <span
                    className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                      accountRole === 'VENUE_OWNER'
                        ? 'border-blue-600 bg-blue-600'
                        : 'border-slate-300'
                    }`}
                  >
                    {accountRole === 'VENUE_OWNER' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  List venues, configure grounds & pricing, and run operations.
                </p>
              </button>
            </div>
          </div>

          {error && (
            <div className="mb-4 rounded-xl bg-red-50 p-3.5 border border-red-200">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit} noValidate>
            <div>
              <label htmlFor="fullName" className="block text-sm font-medium text-slate-700">
                Full Name *
              </label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  clearFieldError('fullName');
                }}
                className={`mt-1 block w-full rounded-xl border px-3.5 py-2.5 text-sm shadow-sm focus:outline-none focus:ring-1 ${
                  fieldErrors.fullName
                    ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
                    : 'border-slate-300 focus:border-brand-500 focus:ring-brand-500'
                }`}
                placeholder={accountRole === 'VENUE_OWNER' ? 'Rohan Kulkarni' : 'Aarav Sharma'}
              />
              {fieldErrors.fullName && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.fullName}</p>
              )}
            </div>

            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-slate-700">
                Mobile Number (10 digits) *
              </label>
              <div className="mt-1 flex rounded-xl shadow-sm">
                <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-slate-300 bg-slate-50 text-slate-500 text-sm font-medium">
                  +91
                </span>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => {
                    setPhone(sanitizePhoneInput(e.target.value));
                    clearFieldError('phone');
                  }}
                  className={`block w-full rounded-r-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-1 ${
                    fieldErrors.phone
                      ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
                      : 'border-slate-300 focus:border-brand-500 focus:ring-brand-500'
                  }`}
                  placeholder="9876543210"
                />
              </div>
              {fieldErrors.phone ? (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.phone}</p>
              ) : (
                <p className="mt-1 text-xs text-slate-500">Enter a valid 10-digit Indian mobile number.</p>
              )}
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                Email Address *
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFieldError('email');
                }}
                className={`mt-1 block w-full rounded-xl border px-3.5 py-2.5 text-sm shadow-sm focus:outline-none focus:ring-1 ${
                  fieldErrors.email
                    ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
                    : 'border-slate-300 focus:border-brand-500 focus:ring-brand-500'
                }`}
                placeholder={accountRole === 'VENUE_OWNER' ? 'owner@arena.com' : 'name@example.com'}
              />
              {fieldErrors.email && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-slate-700">
                  Password *
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearFieldError('password');
                  }}
                  className={`mt-1 block w-full rounded-xl border px-3.5 py-2.5 text-sm shadow-sm focus:outline-none focus:ring-1 ${
                    fieldErrors.password
                      ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
                      : 'border-slate-300 focus:border-brand-500 focus:ring-brand-500'
                  }`}
                  placeholder="Min. 8 characters"
                />
                {fieldErrors.password && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.password}</p>
                )}
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-slate-700">
                  Confirm Password *
                </label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    clearFieldError('confirmPassword');
                  }}
                  className={`mt-1 block w-full rounded-xl border px-3.5 py-2.5 text-sm shadow-sm focus:outline-none focus:ring-1 ${
                    fieldErrors.confirmPassword
                      ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
                      : 'border-slate-300 focus:border-brand-500 focus:ring-brand-500'
                  }`}
                  placeholder="Re-enter password"
                />
                {fieldErrors.confirmPassword && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.confirmPassword}</p>
                )}
              </div>
            </div>
            <p className="text-xs text-slate-500">
              Password must be at least 8 characters and include both letters and numbers.
            </p>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className={`w-full flex justify-center py-2.5 px-4 border border-transparent rounded-xl shadow-sm text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 transition-colors ${
                  accountRole === 'VENUE_OWNER'
                    ? 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500'
                    : 'bg-brand-600 hover:bg-brand-700 focus:ring-brand-500'
                }`}
              >
                {isSubmitting
                  ? 'Creating account...'
                  : accountRole === 'VENUE_OWNER'
                  ? 'Create Turf Owner Account'
                  : 'Create Player Account'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <RegisterFormContent />
    </Suspense>
  );
}
