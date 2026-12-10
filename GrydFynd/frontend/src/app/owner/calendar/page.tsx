'use client';

import React from 'react';
import Link from 'next/link';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import Header from '@/components/ui/Header';
import Footer from '@/components/ui/Footer';
import { OwnerCalendar } from '@/components/calendar/OwnerCalendar';

export default function OwnerCalendarPage() {
  return (
    <ProtectedRoute allowedRoles={['VENUE_OWNER', 'VENUE_MANAGER', 'GROUND_STAFF']}>
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Header />
        <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7">
          <div className="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Link href="/owner/dashboard" className="text-brand-600 hover:underline font-medium">
                  ← Back to Owner Dashboard
                </Link>
                <span>/</span>
                <span className="font-semibold text-slate-800">Calendar</span>
              </div>
              <h1 className="text-2xl font-bold text-slate-900 mt-1">
                Schedule &amp; Court Calendar
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Live block schedule of online bookings, walk-ins, holds, and maintenance across your grounds.
              </p>
            </div>
          </div>

          <OwnerCalendar />
        </main>
        <Footer />
      </div>
    </ProtectedRoute>
  );
}
