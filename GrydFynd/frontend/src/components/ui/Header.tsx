'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import {
  getDefaultHomeRoute,
  getPortalLabel,
  hasAdminAccess,
  hasFinanceAccess,
  hasStrictOwnerAccess,
  PortalMode,
  resolveUserPortal,
} from '@/lib/auth/roles';
import { PlayerNotificationBell } from '@/components/ui/PlayerNotificationBell';

interface NavLinkItem {
  href: string;
  label: string;
  tone?: 'default' | 'green' | 'blue' | 'amber' | 'red';
  description?: string;
}

function activeToneClasses(tone: NavLinkItem['tone'], isActive: boolean): string {
  if (isActive) {
    switch (tone) {
      case 'blue':
        return 'bg-blue-50 text-blue-700 border-blue-200/80';
      case 'amber':
        return 'bg-amber-50 text-amber-800 border-amber-200/80';
      case 'red':
        return 'bg-red-50 text-red-700 border-red-200/80';
      default:
        return 'bg-brand-50 text-brand-700 border-brand-200/80';
    }
  }
  switch (tone) {
    case 'blue':
      return 'text-slate-600 border-transparent hover:text-blue-700 hover:bg-blue-50/70';
    case 'amber':
      return 'text-slate-600 border-transparent hover:text-amber-800 hover:bg-amber-50/70';
    case 'green':
      return 'text-brand-700 border-transparent hover:text-brand-800 hover:bg-brand-50';
    default:
      return 'text-slate-600 border-transparent hover:text-slate-900 hover:bg-slate-100/80';
  }
}

function portalBadgeClasses(portal: PortalMode): string {
  switch (portal) {
    case 'OWNER':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'STAFF':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'FINANCE':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'ADMIN':
      return 'bg-purple-50 text-purple-700 border-purple-200';
    case 'PLAYER':
    default:
      return 'bg-brand-50 text-brand-700 border-brand-200';
  }
}

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<'bookings' | 'finance' | null>(null);
  const navRef = useRef<HTMLDivElement>(null);

  const portal: PortalMode = isAuthenticated ? resolveUserPortal(user) : 'PLAYER';
  const brandHref = isAuthenticated ? getDefaultHomeRoute(user, portal) : '/';
  const isStrictOwner = hasStrictOwnerAccess(user);
  const isFinanceOrAdmin = hasFinanceAccess(user) || hasAdminAccess(user);
  const hasTenant = (user?.memberships || []).length > 0;

  useEffect(() => {
    setOpenDropdown(null);
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpenDropdown(null);
        setMobileMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const primaryLinks: NavLinkItem[] = [];
  const bookingsLinks: NavLinkItem[] = [];
  const financeLinks: NavLinkItem[] = [];

  if (!isAuthenticated) {
    primaryLinks.push(
      { href: '/search', label: 'Find Venues', tone: 'green' },
      { href: '/open-games', label: 'Open Games', tone: 'blue' },
      { href: '/register?role=owner', label: 'For Turf Owners', tone: 'default' }
    );
  } else if (portal === 'PLAYER') {
    primaryLinks.push(
      { href: '/search', label: 'Find Venues', tone: 'green' },
      { href: '/open-games', label: 'Open Games', tone: 'blue' },
      { href: '/bookings', label: 'My Bookings', tone: 'default' }
    );
  } else if (portal === 'OWNER') {
    if (!hasTenant) {
      primaryLinks.push({
        href: '/owner/onboarding',
        label: 'Complete Facility Setup',
        tone: 'blue',
      });
    } else {
      primaryLinks.push(
        { href: '/owner/dashboard', label: 'Dashboard', tone: 'green' },
        { href: '/owner/venues', label: 'Venues', tone: 'green' },
        { href: '/owner/calendar', label: 'Calendar', tone: 'green' },
        { href: '/owner/open-games', label: 'Open Games', tone: 'blue' }
      );
      bookingsLinks.push(
        {
          href: '/staff/bookings',
          label: 'All Bookings',
          description: 'View bookings, check-ins & collect balances',
          tone: 'default',
        },
        {
          href: '/staff/pos',
          label: 'Walk-in / Phone Booking',
          description: 'Record offline, phone, or WhatsApp bookings',
          tone: 'amber',
        }
      );

      if (isStrictOwner || isFinanceOrAdmin) {
        financeLinks.push(
          {
            href: '/owner/finance/summary',
            label: 'Summary & Earnings',
            description: 'Balances, accruals & commissions',
            tone: 'green',
          },
          {
            href: '/owner/finance/settlements',
            label: 'Settlements',
            description: 'Batches & payout statements',
            tone: 'green',
          },
          {
            href: '/owner/finance/documents',
            label: 'Documents & Receipts',
            description: 'PDF receipts & statements',
            tone: 'default',
          },
          {
            href: '/owner/refunds',
            label: 'Refunds & Policy',
            description: 'Cancellation rules & refund payouts',
            tone: 'red',
          }
        );
      } else {
        financeLinks.push({
          href: '/owner/refunds',
          label: 'Refunds & Policy',
          description: 'Cancellation rules & refund payouts',
          tone: 'red',
        });
      }
    }
  } else if (portal === 'STAFF') {
    primaryLinks.push(
      { href: '/staff/dashboard', label: 'Dashboard', tone: 'amber' },
      { href: '/staff/pos', label: 'Walk-in Booking', tone: 'amber' },
      { href: '/staff/bookings', label: 'All Bookings', tone: 'default' },
      { href: '/owner/open-games', label: 'Open Games', tone: 'blue' },
      { href: '/staff/calendar', label: 'Calendar', tone: 'green' }
    );
  } else if (portal === 'FINANCE') {
    primaryLinks.push(
      { href: '/owner/finance/summary', label: 'Finance Summary', tone: 'green' },
      { href: '/owner/finance/settlements', label: 'Settlements', tone: 'green' },
      { href: '/owner/refunds', label: 'Refunds', tone: 'red' }
    );
    financeLinks.push(
      {
        href: '/owner/finance/documents',
        label: 'Documents & Receipts',
        description: 'PDF receipts & statements',
        tone: 'default',
      },
      {
        href: '/admin/finance/trial-balance',
        label: 'Ledger & Trial Balance',
        description: 'Double-entry balance integrity',
        tone: 'blue',
      },
      {
        href: '/admin/finance/ledger',
        label: 'General Ledger',
        description: 'Journal entries & postings',
        tone: 'blue',
      },
      {
        href: '/admin/finance/reconciliation',
        label: 'Reconciliation',
        description: 'Gateway & compensation cases',
        tone: 'blue',
      },
      {
        href: '/admin/finance/posting-review',
        label: 'Posting Queue',
        description: 'Pending events & backfill',
        tone: 'blue',
      }
    );
  } else if (portal === 'ADMIN') {
    primaryLinks.push({ href: '/admin/dashboard', label: 'Admin Dashboard', tone: 'blue' });
    financeLinks.push(
      {
        href: '/admin/finance/trial-balance',
        label: 'Ledger & Trial Balance',
        description: 'Double-entry balance integrity',
        tone: 'blue',
      },
      {
        href: '/admin/finance/ledger',
        label: 'General Ledger',
        description: 'Journal entries & postings',
        tone: 'blue',
      },
      {
        href: '/admin/finance/reconciliation',
        label: 'Reconciliation',
        description: 'Gateway & compensation cases',
        tone: 'blue',
      },
      {
        href: '/admin/finance/posting-review',
        label: 'Posting Queue',
        description: 'Pending events & backfill',
        tone: 'blue',
      }
    );
  }

  const isRouteActive = (href: string) => {
    const cleanHref = href.split('?')[0];
    if (cleanHref === '/') return pathname === '/';
    return pathname === cleanHref || pathname?.startsWith(cleanHref + '/');
  };

  const bookingsActive = bookingsLinks.some((l) => isRouteActive(l.href));
  const financeActive = financeLinks.some((l) => isRouteActive(l.href));

  const handleSignOut = async () => {
    await logout();
    router.replace('/login');
  };

  return (
    <header
      ref={navRef}
      className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-slate-200/80 shadow-[0_1px_3px_0_rgb(0_0_0/0.03)] transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Left: Brand Logo */}
          <Link href={brandHref} className="flex items-center gap-2.5 flex-shrink-0 group">
            <div className="w-9 h-9 bg-gradient-to-br from-brand-500 to-brand-700 rounded-xl flex items-center justify-center shadow-sm shadow-brand-600/25 group-hover:scale-105 transition-transform duration-200">
              <span className="text-white font-bold text-base">G</span>
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900">
              Gryd<span className="text-brand-600">Fynd</span>
            </span>
          </Link>

          {/* Center: Clean Role-Scoped Navigation */}
          <nav className="hidden md:flex items-center gap-1 lg:gap-1.5" aria-label="Main navigation">
            {primaryLinks.map((item) => {
              const active = isRouteActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`whitespace-nowrap px-3 py-2 rounded-lg text-sm font-medium border transition-all duration-150 ${activeToneClasses(
                    item.tone,
                    active
                  )}`}
                >
                  {item.label}
                </Link>
              );
            })}

            {bookingsLinks.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenDropdown((prev) => (prev === 'bookings' ? null : 'bookings'))}
                  aria-expanded={openDropdown === 'bookings'}
                  aria-haspopup="menu"
                  className={`inline-flex items-center gap-1 whitespace-nowrap px-3 py-2 rounded-lg text-sm font-medium border transition-all duration-150 ${
                    bookingsActive || openDropdown === 'bookings'
                      ? 'bg-brand-50 text-brand-700 border-brand-200/80'
                      : 'text-slate-600 border-transparent hover:text-slate-900 hover:bg-slate-100/80'
                  }`}
                >
                  <span>Bookings</span>
                  <svg
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      openDropdown === 'bookings' ? 'rotate-180' : ''
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {openDropdown === 'bookings' && (
                  <div
                    role="menu"
                    className="animate-fade-in absolute left-0 mt-2 w-64 rounded-2xl bg-white border border-slate-200/90 shadow-xl shadow-slate-900/10 p-2 z-50"
                  >
                    {bookingsLinks.map((item) => {
                      const active = isRouteActive(item.href);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          role="menuitem"
                          onClick={() => setOpenDropdown(null)}
                          className={`block rounded-xl px-3 py-2.5 transition-colors ${
                            active
                              ? 'bg-brand-50 text-brand-800'
                              : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                          }`}
                        >
                          <div className="text-sm font-semibold">{item.label}</div>
                          {item.description && (
                            <div className="text-xs text-slate-500 mt-0.5">{item.description}</div>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {financeLinks.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenDropdown((prev) => (prev === 'finance' ? null : 'finance'))}
                  aria-expanded={openDropdown === 'finance'}
                  aria-haspopup="menu"
                  className={`inline-flex items-center gap-1 whitespace-nowrap px-3 py-2 rounded-lg text-sm font-medium border transition-all duration-150 ${
                    financeActive || openDropdown === 'finance'
                      ? 'bg-blue-50 text-blue-700 border-blue-200/80'
                      : 'text-slate-600 border-transparent hover:text-blue-700 hover:bg-blue-50/70'
                  }`}
                >
                  <span>Finance</span>
                  <svg
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      openDropdown === 'finance' ? 'rotate-180' : ''
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {openDropdown === 'finance' && (
                  <div
                    role="menu"
                    className="animate-fade-in absolute right-0 mt-2 w-72 rounded-2xl bg-white border border-slate-200/90 shadow-xl shadow-slate-900/10 p-2 z-50"
                  >
                    {financeLinks.map((item) => {
                      const active = isRouteActive(item.href);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          role="menuitem"
                          onClick={() => setOpenDropdown(null)}
                          className={`block rounded-xl px-3 py-2.5 transition-colors ${
                            active
                              ? 'bg-blue-50 text-blue-800'
                              : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                          }`}
                        >
                          <div className="text-sm font-semibold">{item.label}</div>
                          {item.description && (
                            <div className="text-xs text-slate-500 mt-0.5">{item.description}</div>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </nav>

          {/* Right: Auth CTA / Notification Bell / Account Pill + Mobile Toggle */}
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            {isAuthenticated && user ? (
              <div className="flex items-center gap-2">
                {portal === 'PLAYER' && <PlayerNotificationBell />}
                <Link
                  href="/account"
                  className="flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-xs font-medium text-slate-800 transition-all"
                >
                  <span className="w-6 h-6 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-xs">
                    {user.fullName ? user.fullName[0].toUpperCase() : 'U'}
                  </span>
                  <span className="hidden sm:inline max-w-[120px] truncate">{user.fullName || user.email}</span>
                  <span
                    className={`hidden lg:inline-flex px-2 py-0.5 rounded-md border text-[10px] font-semibold ${portalBadgeClasses(
                      portal
                    )}`}
                  >
                    {getPortalLabel(portal)}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="text-xs font-semibold text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg px-2.5 py-1.5 transition-all"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/login" className="btn-secondary text-xs px-3.5 py-2">
                  Sign In
                </Link>
                <Link href="/register" className="btn-primary text-xs px-3.5 py-2">
                  Get Started
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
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
          <nav
            className="md:hidden animate-fade-in border-t border-slate-200/80 py-3 space-y-4 max-h-[75vh] overflow-y-auto"
            aria-label="Mobile navigation"
          >
            {isAuthenticated && (
              <div className="px-2 flex items-center justify-between">
                <span className="text-xs text-slate-500">Signed in as</span>
                <span className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${portalBadgeClasses(portal)}`}>
                  {getPortalLabel(portal)}
                </span>
              </div>
            )}

            <div className="space-y-1">
              <div className="px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {portal === 'PLAYER' ? 'Explore' : 'Workspace'}
              </div>
              {primaryLinks.map((item) => (
                <Link
                  key={`mobile-${item.href}`}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block px-3 py-2 rounded-xl text-sm font-medium border ${activeToneClasses(
                    item.tone,
                    isRouteActive(item.href)
                  )}`}
                >
                  {item.label}
                </Link>
              ))}
            </div>

            {bookingsLinks.length > 0 && (
              <div className="space-y-1">
                <div className="px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Bookings
                </div>
                {bookingsLinks.map((item) => (
                  <Link
                    key={`mobile-${item.href}`}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`block px-3 py-2 rounded-xl text-sm font-medium border ${activeToneClasses(
                      item.tone,
                      isRouteActive(item.href)
                    )}`}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            )}

            {financeLinks.length > 0 && (
              <div className="space-y-1">
                <div className="px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Finance
                </div>
                {financeLinks.map((item) => (
                  <Link
                    key={`mobile-${item.href}`}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`block px-3 py-2 rounded-xl text-sm font-medium border ${activeToneClasses(
                      item.tone,
                      isRouteActive(item.href)
                    )}`}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            )}
          </nav>
        )}
      </div>
    </header>
  );
}
