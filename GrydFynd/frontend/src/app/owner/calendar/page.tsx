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
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Header />
        <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <Link href="/owner/dashboard" className="text-brand-600 hover:underline font-medium">
                  ← Back to Owner Dashboard
                </Link>
                <span>/</span>
                <span className="font-semibold text-gray-800">Unified Calendar</span>
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mt-1">
                Unified Booking &amp; Maintenance Calendar
              </h1>
              <p className="text-xs text-gray-500">
                Live schedule of bookings, holds, and maintenance blocks across all your grounds.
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
