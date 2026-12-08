'use client';

import React from 'react';
import Link from 'next/link';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { useAuth } from '@/hooks/useAuth';
import { hasOwnerAccess } from '@/lib/auth/roles';
import Header from '@/components/ui/Header';
import Footer from '@/components/ui/Footer';
import { PosBookingHistory } from '@/components/pos/PosBookingHistory';

function StaffBookingsContent() {
  const { user } = useAuth();
  const isOwner = hasOwnerAccess(user);

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="mb-4 flex items-center gap-2 text-xs text-gray-500">
          <Link
            href={isOwner ? '/owner/dashboard' : '/staff/dashboard'}
            className="text-brand-600 hover:underline font-medium"
          >
            ← Back to {isOwner ? 'Owner Dashboard' : 'Staff Dashboard'}
          </Link>
          <span>/</span>
          <span className="font-semibold text-gray-800">All Bookings</span>
        </div>
        <PosBookingHistory />
      </main>
      <Footer />
    </div>
  );
}

export default function StaffBookingsPage() {
  return (
    <ProtectedRoute allowedRoles={['GROUND_STAFF', 'VENUE_MANAGER', 'VENUE_OWNER', 'PLATFORM_ADMIN']}>
      <StaffBookingsContent />
    </ProtectedRoute>
  );
}
