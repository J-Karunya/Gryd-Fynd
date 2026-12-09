'use client';

import React from 'react';
import Link from 'next/link';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { useAuth } from '@/hooks/useAuth';
import Header from '@/components/ui/Header';
import Footer from '@/components/ui/Footer';

function AdminDashboardContent() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />
      <main className="flex-grow max-w-5xl w-full mx-auto px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-800">
              Platform Governance
            </span>
            <h1 className="text-2xl font-bold text-gray-900 mt-1">GrydFynd Platform Administration</h1>
            <p className="text-xs text-gray-500">
              Signed in as {user?.fullName} ({user?.email})
            </p>
          </div>
          <Link
            href="/account"
            className="px-3.5 py-2 text-xs font-medium text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            My Account
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
          <Link
            href="/admin/finance/trial-balance"
            className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm hover:border-blue-400 transition-colors"
          >
            <span className="text-xs font-semibold text-gray-400 uppercase">Accounting</span>
            <p className="text-lg font-bold text-gray-900 mt-1">Ledger &amp; Trial Balance</p>
            <span className="text-xs text-blue-600 mt-1 inline-block">Review integrity →</span>
          </Link>

          <Link
            href="/admin/finance/reconciliation"
            className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm hover:border-blue-400 transition-colors"
          >
            <span className="text-xs font-semibold text-gray-400 uppercase">Payments</span>
            <p className="text-lg font-bold text-gray-900 mt-1">Reconciliation Cases</p>
            <span className="text-xs text-blue-600 mt-1 inline-block">Inspect cases →</span>
          </Link>

          <Link
            href="/admin/finance/posting-review"
            className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm hover:border-blue-400 transition-colors"
          >
            <span className="text-xs font-semibold text-gray-400 uppercase">Operations</span>
            <p className="text-lg font-bold text-gray-900 mt-1">Posting Queue</p>
            <span className="text-xs text-blue-600 mt-1 inline-block">View pending events →</span>
          </Link>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <h2 className="text-base font-semibold text-gray-900 mb-2">Platform Security &amp; Access Control</h2>
          <p className="text-sm text-gray-600">
            Role-based access control is enforced across all player, facility partner, staff, and financial operations.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={['PLATFORM_ADMIN']}>
      <AdminDashboardContent />
    </ProtectedRoute>
  );
}
