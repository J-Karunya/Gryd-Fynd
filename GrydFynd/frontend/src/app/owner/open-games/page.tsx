'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Header from '@/components/ui/Header';
import Footer from '@/components/ui/Footer';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { useAuth } from '@/hooks/useAuth';
import {
  checkInTenantParticipant,
  fetchTenantOpenGameDetail,
  fetchTenantOpenGames,
  postTenantOpenGameMessage,
  updateTenantOpenGameStatus,
} from '@/lib/api/opengames';
import type { OpenGameDetail, OpenGameStatus, OwnerOpenGame } from '@/types/opengame';
import type { TenantMembership } from '@/types/auth';
import {
  BoltIcon,
  CalendarIcon,
  CheckCircleIcon,
  PhoneIcon,
  UsersIcon,
} from '@/components/ui/Icons';
import { StatusPill } from '@/components/ui/StatusPill';

function formatWindow(startIso: string, endIso: string, tz?: string) {
  const zone = tz || 'Asia/Kolkata';
  const datePart = new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: zone,
  }).format(new Date(startIso));
  const timeFmt = new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: zone,
  });
  return `${datePart} · ${timeFmt.format(new Date(startIso))} – ${timeFmt.format(new Date(endIso))}`;
}

function OwnerOpenGamesContent() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const initialGameParam = searchParams.get('gameId');

  const memberships: TenantMembership[] = useMemo(
    () =>
      (user?.memberships || []).filter((m) =>
        ['VENUE_OWNER', 'VENUE_MANAGER', 'GROUND_STAFF'].includes(m.role)
      ),
    [user?.memberships]
  );

  const [tenantId, setTenantId] = useState<string>('');
  const [games, setGames] = useState<OwnerOpenGame[]>([]);
  const [statusFilter, setStatusFilter] = useState<'ALL' | OpenGameStatus>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Slide-over Inspector Drawer state
  const [selectedGameId, setSelectedGameId] = useState<string | null>(initialGameParam);
  const [drawerDetail, setDrawerDetail] = useState<OpenGameDetail | null>(null);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [drawerActing, setDrawerActing] = useState(false);
  const [drawerError, setDrawerError] = useState<string | null>(null);
  const [statusReason, setStatusReason] = useState('');
  const [venueNote, setVenueNote] = useState('');

  const activeMembership = memberships.find((m) => m.tenantId === tenantId);
  const canMutateStatus =
    activeMembership?.role === 'VENUE_OWNER' || activeMembership?.role === 'VENUE_MANAGER';

  useEffect(() => {
    if (!tenantId && memberships.length > 0) {
      setTenantId(memberships[0].tenantId);
    }
  }, [memberships, tenantId]);

  const loadGames = useCallback(async () => {
    if (!tenantId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const res = await fetchTenantOpenGames(tenantId);
    if (res.ok && res.data) {
      setGames(res.data);
      setError(null);
    } else if (!res.ok) {
      setError(res.error ?? 'Failed to load Open Games hosted at your venues.');
    }
    setLoading(false);
  }, [tenantId]);

  useEffect(() => {
    loadGames();
  }, [loadGames]);

  const loadDrawer = useCallback(
    async (gId: string) => {
      if (!tenantId) return;
      setDrawerLoading(true);
      setDrawerError(null);
      const res = await fetchTenantOpenGameDetail(tenantId, gId);
      setDrawerLoading(false);
      if (res.ok && res.data) {
        setDrawerDetail(res.data);
      } else if (!res.ok) {
        setDrawerError(res.error ?? 'Could not load Open Game details.');
      }
    },
    [tenantId]
  );

  useEffect(() => {
    if (selectedGameId && tenantId) {
      loadDrawer(selectedGameId);
    }
  }, [selectedGameId, tenantId, loadDrawer]);

  const handleCheckIn = async (participantId: string, nextState: boolean) => {
    if (!tenantId || !selectedGameId) return;
    setDrawerActing(true);
    setDrawerError(null);
    const res = await checkInTenantParticipant(tenantId, selectedGameId, participantId, nextState);
    setDrawerActing(false);
    if (res.ok && res.data) {
      setDrawerDetail(res.data);
      loadGames();
    } else if (!res.ok) {
      setDrawerError(res.error ?? 'Failed to update check-in.');
    }
  };

  const handleStatusChange = async (nextStatus: OpenGameStatus) => {
    if (!tenantId || !selectedGameId) return;
    setDrawerActing(true);
    setDrawerError(null);
    const res = await updateTenantOpenGameStatus(
      tenantId,
      selectedGameId,
      nextStatus,
      statusReason
    );
    setDrawerActing(false);
    if (res.ok && res.data) {
      setDrawerDetail(res.data);
      setStatusReason('');
      loadGames();
    } else if (!res.ok) {
      setDrawerError(res.error ?? 'Status change failed.');
    }
  };

  const handlePostVenueNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenantId || !selectedGameId || !venueNote.trim()) return;
    setDrawerActing(true);
    setDrawerError(null);
    const res = await postTenantOpenGameMessage(tenantId, selectedGameId, venueNote.trim());
    setDrawerActing(false);
    if (res.ok && res.data) {
      setDrawerDetail(res.data);
      setVenueNote('');
    } else if (!res.ok) {
      setDrawerError(res.error ?? 'Could not send venue announcement.');
    }
  };

  const filteredGames = useMemo(
    () =>
      statusFilter === 'ALL' ? games : games.filter((g) => g.status === statusFilter),
    [games, statusFilter]
  );

  const summaryCounts = useMemo(() => {
    const active = games.filter((g) => g.status === 'OPEN' || g.status === 'FULL');
    return {
      activeMatches: active.length,
      expectedPlayers: active.reduce((acc, g) => acc + g.confirmedPlayers, 0),
      checkedIn: active.reduce((acc, g) => acc + g.checkedInPlayers, 0),
    };
  }, [games]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Header />
      <main className="flex-1 py-8">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                <Link href="/owner/dashboard" className="text-brand-700 font-semibold hover:underline">
                  Dashboard
                </Link>
                <span>/</span>
                <span className="font-medium text-slate-800">Open Games at Venues</span>
              </div>
              <h1 className="text-2xl font-extrabold text-slate-900">Open Games at Your Venues</h1>
              <p className="text-sm text-slate-600 mt-1">
                Monitor player-hosted Open Games on your turfs, check in arriving players at the gate, and manage match access if needed.
              </p>
            </div>

            {memberships.length > 1 && (
              <select
                value={tenantId}
                onChange={(e) => setTenantId(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800"
              >
                {memberships.map((m) => (
                  <option key={m.tenantId} value={m.tenantId}>
                    {m.businessName}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-slate-500">Upcoming Open Games</div>
                <div className="text-2xl font-extrabold text-slate-900 mt-1">
                  {summaryCounts.activeMatches}
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center flex-shrink-0">
                <BoltIcon className="w-5 h-5" />
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-slate-500">Confirmed Players Expected</div>
                <div className="text-2xl font-extrabold text-brand-700 mt-1">
                  {summaryCounts.expectedPlayers}
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center flex-shrink-0">
                <UsersIcon className="w-5 h-5" />
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-slate-500">Checked In at Venue</div>
                <div className="text-2xl font-extrabold text-emerald-700 mt-1">
                  {summaryCounts.checkedIn}
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center flex-shrink-0">
                <CheckCircleIcon className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Status Filter */}
          <div className="flex flex-wrap items-center gap-2">
            {([
              { value: 'ALL', label: 'All' },
              { value: 'OPEN', label: 'Open' },
              { value: 'FULL', label: 'Full' },
              { value: 'CLOSED', label: 'Paused' },
              { value: 'CANCELLED', label: 'Cancelled' },
              { value: 'COMPLETED', label: 'Completed' },
            ] as const).map(({ value, label }) => (
              <button
                key={value}
                type="button"
                onClick={() => setStatusFilter(value)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold border transition-colors ${
                  statusFilter === value
                    ? 'bg-brand-600 text-white border-brand-600 shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-24 rounded-2xl bg-slate-200 animate-pulse" />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          ) : filteredGames.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
              <p className="text-base font-bold text-slate-900">No matching Open Games at your venues</p>
              <p className="text-sm text-slate-500 mt-1">
                When players open their confirmed slots to teammates, arrival headcounts, rosters, and gate check-ins appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5">Match &amp; Booking</th>
                      <th className="px-5 py-3.5">Venue &amp; Ground</th>
                      <th className="px-5 py-3.5">Slot Window</th>
                      <th className="px-5 py-3.5">Headcount &amp; Check-In</th>
                      <th className="px-5 py-3.5">Host Contact</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Manage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {filteredGames.map((g) => (
                      <tr key={g.gameId} className="hover:bg-slate-50/70">
                        <td className="px-5 py-4">
                          <div className="font-semibold text-slate-900">{g.title}</div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {g.sportName}
                            {g.bookingReference ? ` · Ref ${g.bookingReference}` : ''}
                            {` · ${g.costShareDisplay}`}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="font-medium text-slate-800">{g.venueName}</div>
                          <div className="text-xs text-slate-500">{g.groundName}</div>
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-700 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarIcon className="w-3.5 h-3.5 text-slate-400" />
                            {formatWindow(g.startTime, g.endTime, g.timezone)}
                          </span>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                            <UsersIcon className="w-4 h-4 text-brand-600" />
                            {g.confirmedPlayers} / {g.totalSpots}
                          </span>
                          <div className="text-xs text-slate-500">
                            {g.checkedInPlayers} checked in
                            {g.pendingRequests > 0 ? ` · ${g.pendingRequests} pending` : ''}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="font-medium text-slate-800">{g.hostName}</div>
                          {g.hostPhone && (
                            <div className="text-xs text-slate-500 inline-flex items-center gap-1 mt-0.5">
                              <PhoneIcon className="w-3 h-3 text-slate-400" />
                              {g.hostPhone}
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <StatusPill value={g.status === 'CLOSED' ? 'Paused' : g.status} />
                        </td>
                        <td className="px-5 py-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedGameId(g.gameId)}
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            Roster &amp; Check-In
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />

      {/* Venue Owner & Staff Management Drawer */}
      {selectedGameId && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]"
          onClick={() => setSelectedGameId(null)}
        >
          <div
            className="w-full max-w-lg bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-700">
                  Venue Gate &amp; Match Operations
                </p>
                <h2 className="text-base font-bold text-slate-900">
                  {drawerDetail?.game.title ?? 'Open Game Details'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedGameId(null)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Close
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-sm">
              {drawerLoading ? (
                <div className="py-12 text-center text-slate-400">Loading match roster...</div>
              ) : drawerError ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  {drawerError}
                </div>
              ) : drawerDetail ? (
                <>
                  {/* Slot & Host Info */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Venue / Ground</span>
                      <span className="font-semibold text-slate-900 text-right">
                        {drawerDetail.game.venueName} — {drawerDetail.game.groundName}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Slot Window</span>
                      <span className="font-semibold text-slate-900 text-right">
                        {formatWindow(
                          drawerDetail.game.startTime,
                          drawerDetail.game.endTime,
                          drawerDetail.game.timezone
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Booking Ref</span>
                      <span className="font-semibold text-slate-900">
                        {drawerDetail.game.bookingReference ?? '—'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Primary Host</span>
                      <span className="font-semibold text-slate-900">
                        {drawerDetail.game.hostName}
                        {drawerDetail.game.hostPhone ? ` (${drawerDetail.game.hostPhone})` : ''}
                      </span>
                    </div>
                  </div>

                  {/* Venue Management Controls */}
                  {canMutateStatus &&
                    drawerDetail.game.status !== 'CANCELLED' &&
                    drawerDetail.game.status !== 'COMPLETED' && (
                      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                        <div className="text-xs font-bold text-slate-900">
                          Venue Management Actions
                        </div>
                        <input
                          type="text"
                          maxLength={255}
                          value={statusReason}
                          onChange={(e) => setStatusReason(e.target.value)}
                          placeholder="Optional reason (e.g. Gate capacity limit, rain pause)"
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                        />
                        <div className="flex flex-wrap gap-2">
                          {drawerDetail.game.status === 'CLOSED' ? (
                            <button
                              type="button"
                              disabled={drawerActing}
                              onClick={() => handleStatusChange('OPEN')}
                              className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
                            >
                              Reopen Joins
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={drawerActing}
                              onClick={() => handleStatusChange('CLOSED')}
                              className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                            >
                              Pause New Joins
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={drawerActing}
                            onClick={() => handleStatusChange('CANCELLED')}
                            className="rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                          >
                            Cancel Open Game
                          </button>
                        </div>
                      </div>
                    )}

                  {/* Confirmed Roster with Gate Check-in */}
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Confirmed Participants ({drawerDetail.game.confirmedCount} /{' '}
                      {drawerDetail.game.totalSpots})
                    </h3>
                    <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                      {drawerDetail.participants
                        .filter((p) => p.status === 'CONFIRMED')
                        .map((p) => (
                          <div
                            key={p.participantId}
                            className="p-3.5 flex items-center justify-between gap-3"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-slate-900 text-xs">
                                  {p.playerName}
                                </span>
                                {p.role === 'HOST' && (
                                  <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700">
                                    Host
                                  </span>
                                )}
                                <span className="text-xs text-slate-500">
                                  ({p.groupSize} {p.groupSize === 1 ? 'player' : 'players'})
                                </span>
                              </div>
                              {p.playerPhone && (
                                <div className="text-[11px] text-slate-500 mt-0.5">
                                  {p.playerPhone}
                                </div>
                              )}
                            </div>
                            <button
                              type="button"
                              disabled={drawerActing}
                              onClick={() => handleCheckIn(p.participantId, !p.checkedIn)}
                              className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors ${
                                p.checkedIn
                                  ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                              }`}
                            >
                              {p.checkedIn ? 'Checked In' : 'Check In'}
                            </button>
                          </div>
                        ))}
                    </div>
                  </div>

                  {/* Post Venue Desk Announcement */}
                  <div className="space-y-2.5 pt-2 border-t border-slate-200">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Venue Lobby Announcements
                    </h3>
                    {drawerDetail.messages && drawerDetail.messages.length > 0 && (
                      <div className="space-y-2 max-h-40 overflow-y-auto">
                        {drawerDetail.messages.map((m) => (
                          <div
                            key={m.messageId}
                            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                          >
                            <span className="font-semibold text-slate-900">{m.senderName}: </span>
                            <span className="text-slate-700">{m.message}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {drawerDetail.game.status !== 'CANCELLED' && (
                      <form onSubmit={handlePostVenueNote} className="flex gap-2">
                        <input
                          type="text"
                          maxLength={500}
                          value={venueNote}
                          onChange={(e) => setVenueNote(e.target.value)}
                          placeholder="Send gate/court note to confirmed players..."
                          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs"
                        />
                        <button
                          type="submit"
                          disabled={drawerActing || !venueNote.trim()}
                          className="rounded-lg bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
                        >
                          Send
                        </button>
                      </form>
                    )}
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function OwnerOpenGamesPage() {
  return (
    <ProtectedRoute allowedRoles={['VENUE_OWNER', 'VENUE_MANAGER', 'GROUND_STAFF']}>
      <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
        <OwnerOpenGamesContent />
      </Suspense>
    </ProtectedRoute>
  );
}
