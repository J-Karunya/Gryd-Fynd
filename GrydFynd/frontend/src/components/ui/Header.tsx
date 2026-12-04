'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { TenantMembership } from '@/types/auth';

/**
 * GrydFynd Navigation Header (Phase 2 Authenticated)
 */
export default function Header() {
  const { user, isAuthenticated, logout } = useAuth();

  const isStrictOwner =
    user?.globalRoles?.includes('VENUE_OWNER') ||
    user?.memberships?.some((m: TenantMembership) => m.role === 'VENUE_OWNER');
  const isOwner =
    isStrictOwner ||
    user?.globalRoles?.includes('VENUE_MANAGER') ||
    user?.memberships?.some((m: TenantMembership) => m.role === 'VENUE_MANAGER');
  const isFinance =
    user?.globalRoles?.includes('FINANCE_MANAGER') ||
    user?.memberships?.some((m: TenantMembership) => m.role === 'FINANCE_MANAGER');
  const isStaff =
    user?.globalRoles?.includes('GROUND_STAFF') ||
    user?.memberships?.some((m: TenantMembership) => m.role === 'GROUND_STAFF');
  const isAdmin = user?.globalRoles?.includes('PLATFORM_ADMIN');

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">G</span>
            </div>
            <span className="text-xl font-bold text-gray-900">
              Gryd<span className="text-brand-600">Fynd</span>
            </span>
          </Link>

          {/* Navigation links */}
          <nav className="hidden md:flex items-center gap-8">
            <Link href="/search" className="text-sm font-medium text-gray-600 hover:text-brand-600 transition-colors">
              Find Venues
            </Link>
            {isAuthenticated && (
              <Link href="/bookings" className="text-sm font-medium text-gray-600 hover:text-brand-600 transition-colors">
                My Bookings
              </Link>
            )}
            {isOwner && (
              <>
                <Link href="/owner/calendar" className="text-sm font-medium text-brand-600 hover:text-brand-700 transition-colors">
                  Calendar
                </Link>
                <Link href="/staff/pos" className="text-sm font-medium text-amber-600 hover:text-amber-700 transition-colors">
                  POS Terminal
                </Link>
                <Link href="/owner/dashboard" className="text-sm font-medium text-gray-600 hover:text-brand-600 transition-colors">
                  Owner Dashboard
                </Link>
                <Link href="/owner/venues" className="text-sm font-medium text-gray-600 hover:text-brand-600 transition-colors">
                  Venues & Grounds
                </Link>
                <Link href="/owner/refunds" className="text-sm font-medium text-gray-600 hover:text-brand-600 transition-colors">
                  Refunds
                </Link>
              </>
            )}
            {(isStrictOwner || isFinance || isAdmin) && (
              <>
                <Link href="/owner/finance/summary" className="text-sm font-medium text-emerald-700 hover:text-emerald-800 transition-colors">
                  Finance
                </Link>
                <Link href="/admin/finance/trial-balance" className="text-sm font-medium text-indigo-600 hover:text-indigo-700 transition-colors">
                  Ledger & Trial Balance
                </Link>
                <Link href="/admin/finance/reconciliation" className="text-sm font-medium text-indigo-600 hover:text-indigo-700 transition-colors">
                  Reconciliation
                </Link>
              </>
            )}
            {isFinance && !isOwner && (
              <Link href="/owner/refunds" className="text-sm font-medium text-gray-600 hover:text-brand-600 transition-colors">
                Refunds
              </Link>
            )}
            {isStaff && !isOwner && (
              <>
                <Link href="/staff/pos" className="text-sm font-medium text-amber-600 hover:text-amber-700 transition-colors">
                  Staff POS
                </Link>
                <Link href="/staff/bookings" className="text-sm font-medium text-gray-600 hover:text-brand-600 transition-colors">
                  Bookings
                </Link>
                <Link href="/staff/calendar" className="text-sm font-medium text-gray-600 hover:text-brand-600 transition-colors">
                  Calendar
                </Link>
              </>
            )}
            {isAdmin && (
              <Link href="/admin/dashboard" className="text-sm font-medium text-purple-600 hover:text-purple-700 transition-colors">
                Platform Admin
              </Link>
            )}
            {!isOwner && !isStaff && !isAdmin && (
              <Link href="/owner/onboarding" className="text-sm font-medium text-gray-600 hover:text-brand-600 transition-colors">
                For Turf Owners
              </Link>
            )}
          </nav>

          {/* Auth State CTA buttons */}
          <div className="flex items-center gap-3">
            {isAuthenticated && user ? (
              <div className="flex items-center gap-3">
                <Link
                  href="/account"
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs font-medium text-gray-800"
                >
                  <span className="w-6 h-6 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-xs">
                    {user.fullName ? user.fullName[0].toUpperCase() : 'U'}
                  </span>
                  <span>{user.fullName || user.email}</span>
                </Link>
                <button
                  onClick={() => logout()}
                  className="text-xs text-gray-500 hover:text-red-600 font-medium px-2 py-1"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Link href="/login" className="btn-secondary text-xs px-4 py-2">
                  Sign In
                </Link>
                <Link href="/register" className="btn-primary text-xs px-4 py-2">
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
