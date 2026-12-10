'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { useAuth } from '@/hooks/useAuth';
import { TenantMembership } from '@/types/auth';
import Header from '@/components/ui/Header';
import Footer from '@/components/ui/Footer';
import { PosDailySummary } from '@/components/pos/PosDailySummary';
import { fetchPosDailySummary } from '@/lib/api/pos';
import type { PosDailySummaryResponse } from '@/types/pos';
import { CalendarIcon, PhoneIcon, PlusIcon, ReceiptIcon } from '@/components/ui/Icons';

function StaffDashboardContent() {
  const { user } = useAuth();
  const staffMembership = user?.memberships?.find(
    (m: TenantMembership) =>
      m.role === 'GROUND_STAFF' || m.role === 'VENUE_MANAGER' || m.role === 'VENUE_OWNER'
  );
  const [summary, setSummary] = useState<PosDailySummaryResponse | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);

  useEffect(() => {
    if (!staffMembership?.tenantId) return;
    setLoadingSummary(true);
    fetchPosDailySummary(staffMembership.tenantId).then((res) => {
      if (res.ok && res.data) {
        setSummary(res.data);
      }
      setLoadingSummary(false);
    });
  }, [staffMembership?.tenantId]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />
      <main className="flex-grow max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
              Staff Operations
            </span>
            <h1 className="text-2xl font-bold text-slate-900 mt-1.5">
              {staffMembership?.businessName || 'Daily Operations'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage walk-in bookings, player check-ins, and daily collections.
            </p>
          </div>
          <Link
            href="/staff/pos"
            className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold"
          >
            <PlusIcon className="w-3.5 h-3.5" />
            New Walk-in Booking
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link
            href="/staff/pos"
            className="group bg-white p-5 rounded-2xl border border-slate-200/80 hover:border-brand-400 hover:shadow-md shadow-xs transition-all flex items-start gap-3.5"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center flex-shrink-0">
              <PhoneIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 group-hover:text-brand-700 transition-colors">Walk-in &amp; Phone Booking</h2>
              <p className="text-xs text-slate-500 mt-1">
                Book slots immediately for walk-in, phone, or WhatsApp players.
              </p>
            </div>
          </Link>
          <Link
            href="/staff/bookings"
            className="group bg-white p-5 rounded-2xl border border-slate-200/80 hover:border-brand-400 hover:shadow-md shadow-xs transition-all flex items-start gap-3.5"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center flex-shrink-0">
              <ReceiptIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 group-hover:text-brand-700 transition-colors">All Bookings &amp; Receipts</h2>
              <p className="text-xs text-slate-500 mt-1">
                Search facility bookings, collect Cash/UPI balances, and print receipts.
              </p>
            </div>
          </Link>
          <Link
            href="/staff/calendar"
            className="group bg-white p-5 rounded-2xl border border-slate-200/80 hover:border-brand-400 hover:shadow-md shadow-xs transition-all flex items-start gap-3.5"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center flex-shrink-0">
              <CalendarIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 group-hover:text-brand-700 transition-colors">Ground Calendar</h2>
              <p className="text-xs text-slate-500 mt-1">
                View live bookings, holds, and maintenance blocks across all courts.
              </p>
            </div>
          </Link>
        </div>

        <PosDailySummary summary={summary} isLoading={loadingSummary} />
      </main>
      <Footer />
    </div>
  );
}

export default function StaffDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={['GROUND_STAFF', 'VENUE_MANAGER', 'VENUE_OWNER', 'PLATFORM_ADMIN']}>
      <StaffDashboardContent />
    </ProtectedRoute>
  );
}
