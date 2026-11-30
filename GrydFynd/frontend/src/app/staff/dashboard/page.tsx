'use client';

import React from 'react';
import Link from 'next/link';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { useAuth } from '@/hooks/useAuth';
import { TenantMembership } from '@/types/auth';
import Header from '@/components/ui/Header';
import Footer from '@/components/ui/Footer';

function StaffDashboardContent() {
  const { user } = useAuth();
  const staffMembership = user?.memberships?.find(
    (m: TenantMembership) => m.role === 'GROUND_STAFF' || m.role === 'VENUE_MANAGER' || m.role === 'VENUE_OWNER'
  );

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />
      <main className="flex-grow max-w-5xl w-full mx-auto px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
              Staff Ground Terminal (POS)
            </span>
            <h1 className="text-2xl font-bold text-gray-900 mt-1">
              {staffMembership?.businessName || 'Ground Operations Terminal'}
            </h1>
            <p className="text-xs text-gray-500">
              Logged in as: {user?.fullName} ({staffMembership?.role || 'Staff'})
            </p>
          </div>
          <Link
            href="/account"
            className="px-3.5 py-2 text-xs font-medium text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            My Account
          </Link>
        </div>

        {/* Phase 2 Operational Status Card */}
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-2">Staff Terminal Authentication Verified</h2>
          <p className="text-sm text-gray-600">
            Your account is authorized under facility <strong>{staffMembership?.businessName}</strong> with role <strong>{staffMembership?.role}</strong>.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
            <div className="p-4 bg-gray-50 rounded-lg border border-gray-100">
              <span className="text-xs font-medium text-gray-500">Shift Status</span>
              <p className="text-base font-bold text-emerald-600 mt-1">Active on Duty</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-lg border border-gray-100">
              <span className="text-xs font-medium text-gray-500">POS Terminal Mode</span>
              <p className="text-base font-bold text-gray-800 mt-1">Walk-in / Phone</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-lg border border-gray-100">
              <span className="text-xs font-medium text-gray-500">Booking Engine (Phase 3)</span>
              <p className="text-base font-bold text-amber-600 mt-1">Awaiting Slot Matrix</p>
            </div>
          </div>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-amber-900">Next Phase Roadmap: Ground POS Quick-Book</h3>
          <p className="text-xs text-amber-700 mt-1">
            In Phase 3 and Phase 4, this screen will render the high-speed touch POS terminal with slot hold timers, cash collection tracking, and customer phone lookup.
          </p>
        </div>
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
