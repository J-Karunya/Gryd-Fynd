'use client';

import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { resolveUserPortal } from '@/lib/auth/roles';

export default function Footer() {
  const { user, isAuthenticated } = useAuth();
  const portal = isAuthenticated ? resolveUserPortal(user) : 'PLAYER';

  return (
    <footer className="bg-white border-t border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
          {/* Brand */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-gradient-to-br from-brand-500 to-brand-700 rounded-lg flex items-center justify-center shadow-sm shadow-brand-600/20">
                <span className="text-white font-bold text-xs">G</span>
              </div>
              <span className="font-bold text-lg text-slate-900">
                Gryd<span className="text-brand-600">Fynd</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 max-w-xs leading-relaxed">
              Sports facility booking, live schedule management, and partner tools across India.
            </p>
          </div>

          {!isAuthenticated ? (
            <>
              <div className="space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Players</div>
                <div className="flex flex-col gap-2 text-sm text-slate-600">
                  <Link href="/search" className="hover:text-brand-600 transition-colors w-fit">Find Venues</Link>
                  <Link href="/open-games" className="hover:text-brand-600 transition-colors w-fit">Open Games</Link>
                  <Link href="/#how-it-works" className="hover:text-brand-600 transition-colors w-fit">How It Works</Link>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Facility Partners</div>
                <div className="flex flex-col gap-2 text-sm text-slate-600">
                  <Link href="/register?role=owner" className="hover:text-blue-600 transition-colors w-fit">For Turf Owners</Link>
                  <Link href="/login?role=owner" className="hover:text-blue-600 transition-colors w-fit">Partner Sign In</Link>
                  <a href="mailto:support@grydfynd.in" className="hover:text-brand-600 transition-colors w-fit">
                    Contact Support
                  </a>
                </div>
              </div>
            </>
          ) : portal === 'OWNER' ? (
            <>
              <div className="space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Partner Workspace</div>
                <div className="flex flex-col gap-2 text-sm text-slate-600">
                  <Link href="/owner/dashboard" className="hover:text-brand-600 transition-colors w-fit">Dashboard</Link>
                  <Link href="/owner/venues" className="hover:text-brand-600 transition-colors w-fit">Venues &amp; Courts</Link>
                  <Link href="/owner/calendar" className="hover:text-brand-600 transition-colors w-fit">Calendar</Link>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Operations &amp; Support</div>
                <div className="flex flex-col gap-2 text-sm text-slate-600">
                  <Link href="/staff/bookings" className="hover:text-brand-600 transition-colors w-fit">All Bookings</Link>
                  <Link href="/owner/finance/summary" className="hover:text-brand-600 transition-colors w-fit">Finance Summary</Link>
                  <a href="mailto:support@grydfynd.in" className="hover:text-brand-600 transition-colors w-fit">
                    Contact Support
                  </a>
                </div>
              </div>
            </>
          ) : portal === 'STAFF' ? (
            <>
              <div className="space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Staff Workspace</div>
                <div className="flex flex-col gap-2 text-sm text-slate-600">
                  <Link href="/staff/dashboard" className="hover:text-brand-600 transition-colors w-fit">Dashboard</Link>
                  <Link href="/staff/pos" className="hover:text-brand-600 transition-colors w-fit">Walk-in Booking</Link>
                  <Link href="/staff/bookings" className="hover:text-brand-600 transition-colors w-fit">All Bookings</Link>
                  <Link href="/owner/open-games" className="hover:text-brand-600 transition-colors w-fit">Open Games</Link>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Support</div>
                <div className="flex flex-col gap-2 text-sm text-slate-600">
                  <Link href="/staff/calendar" className="hover:text-brand-600 transition-colors w-fit">Calendar</Link>
                  <a href="mailto:support@grydfynd.in" className="hover:text-brand-600 transition-colors w-fit">
                    Contact Support
                  </a>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Player</div>
                <div className="flex flex-col gap-2 text-sm text-slate-600">
                  <Link href="/search" className="hover:text-brand-600 transition-colors w-fit">Find Venues</Link>
                  <Link href="/open-games" className="hover:text-brand-600 transition-colors w-fit">Open Games</Link>
                  <Link href="/bookings" className="hover:text-brand-600 transition-colors w-fit">My Bookings</Link>
                  <Link href="/notifications" className="hover:text-brand-600 transition-colors w-fit">Notifications</Link>
                  <Link href="/account" className="hover:text-brand-600 transition-colors w-fit">My Account</Link>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Support</div>
                <div className="flex flex-col gap-2 text-sm text-slate-600">
                  <a href="mailto:support@grydfynd.in" className="hover:text-brand-600 transition-colors w-fit">
                    Contact Support
                  </a>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-slate-400">
            &copy; {new Date().getFullYear()} GrydFynd. Made in India.
          </p>
          <span className="text-xs text-slate-400">
            Real-time slot availability &middot; Zero double bookings
          </span>
        </div>
      </div>
    </footer>
  );
}
