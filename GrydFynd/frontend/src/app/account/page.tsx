'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { useAuth } from '@/hooks/useAuth';
import { updateProfileApi } from '@/lib/api/users';
import { RoleType, TenantMembership } from '@/types/auth';
import {
  getDefaultHomeRoute,
  getPortalLabel,
  resolveUserPortal,
} from '@/lib/auth/roles';
import {
  sanitizePhoneInput,
  validateFullName,
  validatePhone,
} from '@/lib/validation/auth';
import Header from '@/components/ui/Header';
import Footer from '@/components/ui/Footer';

function formatRoleLabel(role: RoleType): string {
  switch (role) {
    case 'CUSTOMER':
      return 'Player';
    case 'VENUE_OWNER':
      return 'Owner';
    case 'VENUE_MANAGER':
      return 'Manager';
    case 'GROUND_STAFF':
      return 'Staff';
    case 'FINANCE_MANAGER':
      return 'Finance';
    case 'PLATFORM_ADMIN':
      return 'Admin';
    default:
      return role.replace(/_/g, ' ');
  }
}

function AccountContent() {
  const router = useRouter();
  const { user, refreshProfile, logout } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone ? sanitizePhoneInput(user.phone) : '');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName || '');
      setPhone(user.phone ? sanitizePhoneInput(user.phone) : '');
    }
  }, [user]);

  const portal = resolveUserPortal(user);
  const homeRoute = getDefaultHomeRoute(user, portal);
  const homeLabel = portal === 'PLAYER' ? 'Find Venues' : `${getPortalLabel(portal)} Dashboard`;
  const memberships = user?.memberships || [];
  const showFacilitiesCard = portal !== 'PLAYER' || memberships.length > 0;

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    const nameErr = validateFullName(fullName);
    if (nameErr) {
      setMessage({ type: 'error', text: nameErr });
      return;
    }

    const phoneErr = validatePhone(phone, false);
    if (phoneErr) {
      setMessage({ type: 'error', text: phoneErr });
      return;
    }

    setIsUpdating(true);
    const res = await updateProfileApi({ fullName: fullName.trim(), phone: phone.trim() });
    if (res.ok) {
      await refreshProfile();
      setMessage({ type: 'success', text: 'Profile updated successfully.' });
    } else {
      setMessage({ type: 'error', text: res.error || 'Failed to update profile.' });
    }
    setIsUpdating(false);
  };

  const handleSignOut = async () => {
    await logout();
    router.replace('/login');
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />
      <main className={`flex-grow w-full mx-auto px-4 py-8 ${showFacilitiesCard ? 'max-w-4xl' : 'max-w-xl'}`}>
        <div className="mb-3 flex items-center gap-2 text-xs text-gray-500">
          <Link href={homeRoute} className="text-brand-600 hover:underline font-medium">
            ← Back to {homeLabel}
          </Link>
          <span>/</span>
          <span className="text-gray-800 font-semibold">My Account</span>
        </div>

        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Account Settings</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Update your name and mobile number.
            </p>
          </div>
          <button
            onClick={handleSignOut}
            className="px-4 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors border border-red-200"
          >
            Sign Out
          </button>
        </div>

        <div className={`grid grid-cols-1 gap-6 ${showFacilitiesCard ? 'md:grid-cols-2' : ''}`}>
          {/* Profile Form */}
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Profile Details</h2>
            {message && (
              <div
                className={`mb-4 p-3 rounded-lg text-sm border ${
                  message.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-red-50 text-red-800 border-red-200'
                }`}
              >
                {message.text}
              </div>
            )}
            <form onSubmit={handleUpdate} className="space-y-4" noValidate>
              <div>
                <label className="block text-sm font-medium text-gray-700">Email</label>
                <input
                  type="email"
                  disabled
                  value={user?.email || ''}
                  className="mt-1 block w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Full Name *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                  placeholder="Aarav Sharma"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Mobile Number (10 digits)</label>
                <div className="mt-1 flex rounded-lg">
                  <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm">
                    +91
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="9876543210"
                    value={phone}
                    onChange={(e) => setPhone(sanitizePhoneInput(e.target.value))}
                    className="block w-full rounded-r-lg border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isUpdating}
                className="w-full btn-primary py-2.5 text-sm rounded-lg"
              >
                {isUpdating ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </div>

          {showFacilitiesCard && (
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-gray-900">Your Facilities</h2>
                  {portal === 'OWNER' && (
                    <Link
                      href="/owner/onboarding"
                      className="text-xs font-semibold text-brand-600 hover:underline"
                    >
                      + Add Facility
                    </Link>
                  )}
                </div>

                {memberships.length > 0 ? (
                  <div className="space-y-2.5">
                    {memberships.map((m: TenantMembership) => (
                      <div
                        key={m.tenantId}
                        className="p-3 bg-gray-50 rounded-lg border border-gray-200 flex items-center justify-between text-xs"
                      >
                        <p className="font-semibold text-gray-900">{m.businessName}</p>
                        <span className="px-2 py-0.5 bg-brand-100 text-brand-800 rounded font-medium">
                          {formatRoleLabel(m.role)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed border-gray-300 p-5 text-center space-y-2">
                    <p className="text-xs text-gray-600">
                      You have not registered a sports facility yet.
                    </p>
                    <Link
                      href="/owner/onboarding"
                      className="inline-block btn-primary px-4 py-1.5 text-xs rounded-lg"
                    >
                      Set Up Facility
                    </Link>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default function AccountPage() {
  return (
    <ProtectedRoute>
      <AccountContent />
    </ProtectedRoute>
  );
}
