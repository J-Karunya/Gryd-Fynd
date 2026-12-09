'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { useAuth } from '@/hooks/useAuth';
import { getTenantMembersApi, addStaffApi, revokeStaffApi } from '@/lib/api/tenants';
import { fetchTenantOpenGames } from '@/lib/api/opengames';
import { TenantMember, TenantMembership, RoleType } from '@/types/auth';
import type { OwnerOpenGame } from '@/types/opengame';
import Header from '@/components/ui/Header';
import Footer from '@/components/ui/Footer';
import {
  ArrowRightIcon,
  BuildingVenueIcon,
  CalendarIcon,
  PhoneIcon,
  PlusIcon,
  ReceiptIcon,
  UsersIcon,
} from '@/components/ui/Icons';

function formatMemberRole(role: RoleType): string {
  switch (role) {
    case 'VENUE_OWNER':
      return 'Owner';
    case 'VENUE_MANAGER':
      return 'Venue Manager';
    case 'GROUND_STAFF':
      return 'Ground Staff';
    default:
      return role.replace(/_/g, ' ');
  }
}

function OwnerDashboardContent() {
  const { user } = useAuth();
  const [selectedTenantId, setSelectedTenantId] = useState<string>('');
  const [members, setMembers] = useState<TenantMember[]>([]);
  const [openGames, setOpenGames] = useState<OwnerOpenGame[]>([]);
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<RoleType>('GROUND_STAFF');
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSubmittingStaff, setIsSubmittingStaff] = useState(false);

  const memberships: TenantMembership[] = useMemo(
    () => user?.memberships || [],
    [user?.memberships]
  );

  useEffect(() => {
    if (memberships.length > 0 && !selectedTenantId) {
      setSelectedTenantId(memberships[0].tenantId);
    }
  }, [memberships, selectedTenantId]);

  const loadMembers = useCallback(async (tenantId: string) => {
    setIsLoadingMembers(true);
    const [mRes, ogRes] = await Promise.all([
      getTenantMembersApi(tenantId),
      fetchTenantOpenGames(tenantId),
    ]);
    if (mRes.ok && mRes.data) {
      setMembers(mRes.data);
    } else {
      setMembers([]);
    }
    if (ogRes.ok && ogRes.data) {
      setOpenGames(ogRes.data.filter((g) => g.status === 'OPEN' || g.status === 'FULL' || g.status === 'CLOSED'));
    } else {
      setOpenGames([]);
    }
    setIsLoadingMembers(false);
  }, []);

  useEffect(() => {
    if (selectedTenantId) {
      loadMembers(selectedTenantId);
    }
  }, [selectedTenantId, loadMembers]);

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTenantId || !newStaffEmail) return;

    setIsSubmittingStaff(true);
    setActionMessage(null);

    const res = await addStaffApi(selectedTenantId, {
      email: newStaffEmail,
      role: newStaffRole,
    });

    if (res.ok) {
      setActionMessage({
        type: 'success',
        text: `Added ${newStaffEmail} as ${formatMemberRole(newStaffRole)}.`,
      });
      setNewStaffEmail('');
      loadMembers(selectedTenantId);
    } else {
      setActionMessage({ type: 'error', text: res.error || 'Failed to add staff member.' });
    }
    setIsSubmittingStaff(false);
  };

  const handleRevokeStaff = async (userId: string, email: string) => {
    if (!confirm(`Are you sure you want to revoke access for ${email}?`)) return;

    setActionMessage(null);
    const res = await revokeStaffApi(selectedTenantId, userId);
    if (res.ok) {
      setActionMessage({ type: 'success', text: `Revoked access for ${email}.` });
      loadMembers(selectedTenantId);
    } else {
      setActionMessage({ type: 'error', text: res.error || 'Failed to revoke staff access.' });
    }
  };

  const activeTenant = memberships.find((m: TenantMembership) => m.tenantId === selectedTenantId);

  if (memberships.length === 0) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Header />
        <main className="flex-grow max-w-2xl w-full mx-auto px-4 py-16 text-center">
          <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
              Turf Partner Setup
            </span>
            <h1 className="text-2xl font-bold text-gray-900">Set up your first sports facility</h1>
            <p className="text-sm text-gray-600">
              Register your business profile first to start adding venues, courts, pricing, and staff.
            </p>
            <div className="pt-2">
              <Link href="/owner/onboarding" className="btn-primary inline-block px-6 py-2.5 text-sm rounded-lg">
                Start Facility Setup →
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />
      <main className="flex-grow max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Top Header & Facility Selector */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-5 border-b border-slate-200 gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brand-50 text-brand-700 border border-brand-200/80">
              Partner Workspace
            </span>
            <h1 className="text-2xl font-bold text-slate-900 mt-1.5">
              {activeTenant ? activeTenant.businessName : 'Facility Dashboard'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage live court schedules, venues, walk-in bookings, and facility team access.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {memberships.length > 1 && (
              <select
                value={selectedTenantId}
                onChange={(e) => setSelectedTenantId(e.target.value)}
                className="bg-white border border-slate-300 rounded-xl text-sm px-3.5 py-2 font-medium text-slate-700 shadow-xs"
              >
                {memberships.map((m: TenantMembership) => (
                  <option key={m.tenantId} value={m.tenantId}>
                    {m.businessName}
                  </option>
                ))}
              </select>
            )}
            <Link
              href={`/owner/venues/new?tenantId=${selectedTenantId}`}
              className="btn-primary inline-flex items-center gap-1.5 text-xs px-4 py-2 rounded-xl font-semibold shadow-sm"
            >
              <PlusIcon className="w-3.5 h-3.5" />
              Add Venue
            </Link>
            <Link
              href="/owner/onboarding"
              className="btn-secondary inline-flex items-center gap-1.5 text-xs px-3.5 py-2 rounded-xl font-medium"
            >
              <PlusIcon className="w-3.5 h-3.5" />
              New Facility
            </Link>
          </div>
        </div>

        {/* Action Message Alert */}
        {actionMessage && (
          <div
            className={`p-3.5 rounded-xl text-sm border ${
              actionMessage.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-red-50 text-red-800 border-red-200'
            }`}
          >
            {actionMessage.text}
          </div>
        )}

        {/* Quick Operational Shortcuts */}
        <section aria-label="Workspace shortcuts" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            href="/owner/calendar"
            className="group rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs hover:border-brand-300 hover:shadow-md transition-all flex items-start gap-3.5"
          >
            <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center flex-shrink-0">
              <CalendarIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold text-slate-900 group-hover:text-brand-700 transition-colors flex items-center justify-between">
                Live Calendar
                <ArrowRightIcon className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
              </div>
              <p className="text-xs text-slate-500 mt-0.5">Court timeline, bookings &amp; maintenance blocks</p>
            </div>
          </Link>

          <Link
            href="/owner/venues"
            className="group rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs hover:border-brand-300 hover:shadow-md transition-all flex items-start gap-3.5"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center flex-shrink-0">
              <BuildingVenueIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold text-slate-900 group-hover:text-brand-700 transition-colors flex items-center justify-between">
                Venues &amp; Courts
                <ArrowRightIcon className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
              </div>
              <p className="text-xs text-slate-500 mt-0.5">Hours, ground specs &amp; slot pricing rules</p>
            </div>
          </Link>

          <Link
            href="/staff/pos"
            className="group rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs hover:border-blue-300 hover:shadow-md transition-all flex items-start gap-3.5"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center flex-shrink-0">
              <PhoneIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold text-slate-900 group-hover:text-blue-700 transition-colors flex items-center justify-between">
                Walk-in &amp; Phone
                <ArrowRightIcon className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
              </div>
              <p className="text-xs text-slate-500 mt-0.5">Create walk-in, phone &amp; WhatsApp bookings</p>
            </div>
          </Link>

          <Link
            href="/staff/bookings"
            className="group rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs hover:border-slate-300 hover:shadow-md transition-all flex items-start gap-3.5"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center flex-shrink-0">
              <ReceiptIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold text-slate-900 group-hover:text-brand-700 transition-colors flex items-center justify-between">
                All Bookings
                <ArrowRightIcon className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
              </div>
              <p className="text-xs text-slate-500 mt-0.5">Search reservations, check-ins &amp; balances</p>
            </div>
          </Link>
        </section>

        {/* Open Games at Your Venues Overview */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center flex-shrink-0 mt-0.5">
                <UsersIcon className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Open Games at Your Venues
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Player-hosted matches inviting teammates onto your booked turfs ({openGames.length} active).
                </p>
              </div>
            </div>
            <Link
              href="/owner/open-games"
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700 transition-colors w-fit"
            >
              Manage &amp; Check In Players
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </Link>
          </div>

          {openGames.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {openGames.slice(0, 3).map((og) => {
                const fillPct = Math.min(100, Math.round((og.confirmedPlayers / Math.max(1, og.totalSpots)) * 100));
                return (
                  <Link
                    key={og.gameId}
                    href={`/owner/open-games?gameId=${og.gameId}`}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 hover:border-brand-300 hover:bg-white transition-all space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-brand-700 bg-brand-50 px-2 py-0.5 rounded-full">
                        {og.sportName}
                      </span>
                      <span className="font-semibold text-slate-600">
                        {og.confirmedPlayers}/{og.totalSpots} joined · {og.checkedInPlayers} in
                      </span>
                    </div>
                    <div className="text-sm font-bold text-slate-900 truncate">{og.title}</div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div className="h-full rounded-full bg-brand-500" style={{ width: `${fillPct}%` }} />
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      {og.venueName} · Host: {og.hostName}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Team Management */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Add Staff Form */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
            <h2 className="text-base font-semibold text-slate-900 mb-1">Invite Staff or Manager</h2>
            <p className="text-xs text-slate-500 mb-4">
              Grant ground staff or a manager access to walk-in bookings and daily schedules.
            </p>

            <form onSubmit={handleAddStaff} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Work Email</label>
                <input
                  type="email"
                  required
                  placeholder="staff@yourclub.in"
                  value={newStaffEmail}
                  onChange={(e) => setNewStaffEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Access Level</label>
                <select
                  value={newStaffRole}
                  onChange={(e) => setNewStaffRole(e.target.value as RoleType)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                >
                  <option value="GROUND_STAFF">Ground Staff (Walk-ins &amp; Check-in)</option>
                  <option value="VENUE_MANAGER">Venue Manager (Full Venue Operations)</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={isSubmittingStaff}
                className="w-full btn-primary py-2.5 text-xs rounded-xl font-semibold"
              >
                {isSubmittingStaff ? 'Assigning...' : 'Add Team Member'}
              </button>
            </form>
          </div>

          {/* Members List */}
          <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Team Members</h2>
                <p className="text-xs text-slate-500">Staff and managers for {activeTenant?.businessName}</p>
              </div>
              <span className="text-xs font-semibold bg-slate-100 text-slate-700 px-3 py-1 rounded-full">
                {members.length} {members.length === 1 ? 'Member' : 'Members'}
              </span>
            </div>

            {isLoadingMembers ? (
              <div className="py-12 text-center text-sm text-slate-400">Loading team members...</div>
            ) : members.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-400">No team members found.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                    <tr>
                      <th className="py-2.5 px-3">Name &amp; Email</th>
                      <th className="py-2.5 px-3">Role</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {members.map((member) => (
                      <tr key={member.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-3">
                          <p className="font-semibold text-slate-900">{member.fullName}</p>
                          <p className="text-slate-500 text-[11px]">{member.email}</p>
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                              member.role === 'VENUE_OWNER'
                                ? 'bg-purple-50 text-purple-700 border border-purple-200'
                                : member.role === 'VENUE_MANAGER'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}
                          >
                            {formatMemberRole(member.role)}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            {member.membershipStatus === 'ACTIVE' ? 'Active' : member.membershipStatus}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          {member.role !== 'VENUE_OWNER' && (
                            <button
                              onClick={() => handleRevokeStaff(member.userId, member.email)}
                              className="text-red-600 hover:text-red-800 font-semibold hover:underline text-[11px]"
                            >
                              Revoke
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default function OwnerDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={['VENUE_OWNER', 'VENUE_MANAGER']}>
      <OwnerDashboardContent />
    </ProtectedRoute>
  );
}
