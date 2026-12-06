'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { TenantMembership } from '@/types/auth';

/**
 * GrydFynd Navigation Header (Phase 2 Authenticated)
 */
export default function Header() {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  const navItems: Array<{ href: string; label: string; className: string }> = [
    { href: '/search', label: 'Find Venues', className: 'text-gray-600 hover:text-brand-600' },
  ];
  if (isAuthenticated) {
    navItems.push({ href: '/bookings', label: 'My Bookings', className: 'text-gray-600 hover:text-brand-600' });
  }
  if (isOwner) {
    navItems.push(
      { href: '/owner/calendar', label: 'Calendar', className: 'text-brand-600 hover:text-brand-700' },
      { href: '/staff/pos', label: 'POS Terminal', className: 'text-amber-600 hover:text-amber-700' },
      { href: '/owner/dashboard', label: 'Owner Dashboard', className: 'text-gray-600 hover:text-brand-600' },
      { href: '/owner/venues', label: 'Venues & Grounds', className: 'text-gray-600 hover:text-brand-600' },
      { href: '/owner/refunds', label: 'Refunds', className: 'text-gray-600 hover:text-brand-600' },
    );
  }
  if (isStrictOwner || isFinance || isAdmin) {
    navItems.push(
      { href: '/owner/finance/summary', label: 'Finance', className: 'text-emerald-700 hover:text-emerald-800' },
      { href: '/admin/finance/trial-balance', label: 'Ledger & Trial Balance', className: 'text-indigo-600 hover:text-indigo-700' },
      { href: '/admin/finance/reconciliation', label: 'Reconciliation', className: 'text-indigo-600 hover:text-indigo-700' },
    );
  }
  if (isFinance && !isOwner) {
    navItems.push({ href: '/owner/refunds', label: 'Refunds', className: 'text-gray-600 hover:text-brand-600' });
  }
  if (isStaff && !isOwner) {
    navItems.push(
      { href: '/staff/pos', label: 'Staff POS', className: 'text-amber-600 hover:text-amber-700' },
      { href: '/staff/bookings', label: 'Bookings', className: 'text-gray-600 hover:text-brand-600' },
      { href: '/staff/calendar', label: 'Calendar', className: 'text-gray-600 hover:text-brand-600' },
    );
  }
  if (isAdmin) {
    navItems.push({ href: '/admin/dashboard', label: 'Platform Admin', className: 'text-purple-600 hover:text-purple-700' });
  }
  if (!isOwner && !isStaff && !isAdmin) {
    navItems.push({ href: '/owner/onboarding', label: 'For Turf Owners', className: 'text-gray-600 hover:text-brand-600' });
  }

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
            {navItems.map((item) => (
              <Link
                key={item.href + item.label}
                href={item.href}
                className={`text-sm font-medium transition-colors ${item.className}`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Auth State CTA buttons + Mobile Menu Toggle */}
          <div className="flex items-center gap-2 sm:gap-3">
            {isAuthenticated && user ? (
              <div className="flex items-center gap-2 sm:gap-3">
                <Link
                  href="/account"
                  className="flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs font-medium text-gray-800"
                >
                  <span className="w-6 h-6 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-xs">
                    {user.fullName ? user.fullName[0].toUpperCase() : 'U'}
                  </span>
                  <span className="hidden sm:inline">{user.fullName || user.email}</span>
                </Link>
                <button
                  onClick={() => logout()}
                  className="text-xs text-gray-500 hover:text-red-600 font-medium px-2 py-1"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 sm:gap-3">
                <Link href="/login" className="btn-secondary text-xs px-3 sm:px-4 py-2">
                  Sign In
                </Link>
                <Link href="/register" className="btn-primary text-xs px-3 sm:px-4 py-2">
                  Get Started
                </Link>
              </div>
            )}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-100"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                {mobileMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {mobileMenuOpen && (
          <nav className="md:hidden border-t border-gray-200 py-3 space-y-1">
            {navItems.map((item) => (
              <Link
                key={`mobile-${item.href}-${item.label}`}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-2 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 ${item.className}`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
}
