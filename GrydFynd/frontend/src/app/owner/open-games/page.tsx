'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/ui/Header';
import Footer from '@/components/ui/Footer';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { useAuth } from '@/hooks/useAuth';
import { fetchTenantOpenGames } from '@/lib/api/opengames';
import type { OwnerOpenGame } from '@/types/opengame';
import type { TenantMembership } from '@/types/auth';
import { CalendarIcon, PhoneIcon, UsersIcon } from '@/components/ui/Icons';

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
  const memberships: TenantMembership[] = useMemo(
    () =>
      (user?.memberships || []).filter((m) =>
        ['VENUE_OWNER', 'VENUE_MANAGER', 'GROUND_STAFF'].includes(m.role)
      ),
    [user?.memberships]
  );

  const [tenantId, setTenantId] = useState<string>('');
  const [games, setGames] = useState<OwnerOpenGame[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!tenantId && memberships.length > 0) {
      setTenantId(memberships[0].tenantId);
    }
  }, [memberships, tenantId]);

  useEffect(() => {
    if (!tenantId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    fetchTenantOpenGames(tenantId).then((res) => {
      if (res.ok && res.data) {
        setGames(res.data);
        setError(null);
      } else if (!res.ok) {
        setError(res.error ?? 'Failed to load Open Games hosted at your venues.');
      }
      setLoading(false);
    });
  }, [tenantId]);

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
                Track confirmed bookings opened by players for group matchmaking, expected arrival headcounts, and host contacts.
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
          ) : games.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
              <p className="text-base font-bold text-slate-900">No upcoming Open Games at your venues</p>
              <p className="text-sm text-slate-500 mt-1">
                When players open their confirmed slots to teammates, match headcounts and host contacts appear here.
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
                      <th className="px-5 py-3.5">Headcount</th>
                      <th className="px-5 py-3.5">Host Contact</th>
                      <th className="px-5 py-3.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {games.map((g) => (
                      <tr key={g.gameId} className="hover:bg-slate-50/70">
                        <td className="px-5 py-4">
                          <Link
                            href={`/open-games/${g.gameId}`}
                            className="font-semibold text-slate-900 hover:text-brand-700"
                          >
                            {g.title}
                          </Link>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {g.sportName}
                            {g.bookingReference ? ` · Ref ${g.bookingReference}` : ''}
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
                            {g.spotsAvailable} open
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
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              g.status === 'OPEN'
                                ? 'bg-emerald-50 text-emerald-700'
                                : g.status === 'FULL'
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {g.status}
                          </span>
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
    </div>
  );
}

export default function OwnerOpenGamesPage() {
  return (
    <ProtectedRoute allowedRoles={['VENUE_OWNER', 'VENUE_MANAGER', 'GROUND_STAFF']}>
      <OwnerOpenGamesContent />
    </ProtectedRoute>
  );
}
