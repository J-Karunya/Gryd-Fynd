'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { BookingStatusBadge } from '@/components/booking/BookingStatusBadge';
import { fetchMyBookings } from '@/lib/api/bookings';
import type { BookingResponse, BookingListResponse } from '@/types/booking';
import Header from '@/components/ui/Header';
import Footer from '@/components/ui/Footer';
import { BuildingVenueIcon, CalendarIcon, ClockIcon } from '@/components/ui/Icons';

function formatDate(iso: string, timezone?: string | null): string {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: timezone || 'Asia/Kolkata',
  }).format(new Date(iso));
}

function BookingRow({ booking }: { booking: BookingResponse }) {
  const needsCheckout =
    booking.bookingStatus === 'HELD' || booking.bookingStatus === 'PAYMENT_PENDING';
  return (
    <Link
      href={needsCheckout ? `/checkout/${booking.bookingId}` : `/bookings/${booking.bookingId}`}
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-xs hover:border-brand-300 hover:shadow-md transition-all"
    >
      <div className="space-y-1.5 flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <BookingStatusBadge status={booking.bookingStatus} />
          <span className="text-xs text-slate-400 font-mono">{booking.bookingReference}</span>
        </div>
        <p className="text-sm font-bold text-slate-900 truncate">{booking.groundName}</p>
        <p className="flex items-center gap-1.5 text-xs text-slate-500 truncate">
          <BuildingVenueIcon className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
          <span className="truncate">{booking.venueName}</span>
        </p>
        <p className="flex items-center gap-1.5 text-xs text-slate-500">
          <ClockIcon className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
          <span>
            {formatDate(booking.startTime, booking.venueTimezone)}
            {' – '}
            {new Intl.DateTimeFormat('en-IN', {
              timeStyle: 'short',
              timeZone: booking.venueTimezone || 'Asia/Kolkata',
            }).format(new Date(booking.endTime))}
          </span>
        </p>
      </div>
      <div className="text-right flex-shrink-0">
        <p className="text-lg font-extrabold text-brand-700">{booking.priceDisplay}</p>
        <p className="text-xs text-slate-400">{booking.currency}</p>
      </div>
    </Link>
  );
}

function BookingsContent() {
  const [data, setData] = useState<BookingListResponse | null>(null);
  const [page, setPage] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setIsLoading(true);
    fetchMyBookings(page, 20).then((res) => {
      if (res.ok && res.data) {
        setData(res.data);
      } else if (!res.ok) {
        setError(res.error ?? 'Failed to load bookings');
      }
      setIsLoading(false);
    });
  }, [page]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Header />
      <main className="flex-1 py-8">
        <div className="mx-auto max-w-2xl px-4 sm:px-6">
          <div className="mb-6">
            <div className="mb-2 flex items-center gap-2 text-xs text-slate-500">
              <Link href="/search" className="text-brand-600 hover:underline font-medium">
                ← Back to Find Venues
              </Link>
              <span>/</span>
              <span className="font-semibold text-slate-800">My Bookings</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900">My Bookings</h1>
                {data && (
                  <p className="text-sm text-slate-500 mt-1">{data.totalElements} {data.totalElements === 1 ? 'booking' : 'bookings'}</p>
                )}
              </div>
              <Link
                href="/open-games"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <CalendarIcon className="w-3.5 h-3.5 text-brand-600" />
                Open Games
              </Link>
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-24 animate-pulse rounded-xl bg-gray-200" />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          ) : !data || data.bookings.length === 0 ? (
            <div className="rounded-xl border border-gray-200 bg-white p-10 text-center shadow-sm">
              <p className="text-gray-500 font-medium">No bookings yet.</p>
              <p className="text-sm text-gray-400 mt-1">
                Browse venues to find and book a slot.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {data.bookings.map((b) => (
                  <BookingRow key={b.bookingId} booking={b} />
                ))}
              </div>

              {/* Pagination */}
              {data.totalPages > 1 && (
                <div className="mt-6 flex items-center justify-between">
                  <button
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    disabled={page === 0}
                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="text-sm text-gray-500">
                    Page {page + 1} of {data.totalPages}
                  </span>
                  <button
                    onClick={() => setPage((p) => p + 1)}
                    disabled={page >= data.totalPages - 1}
                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default function BookingsPage() {
  return (
    <ProtectedRoute allowedRoles={['CUSTOMER']}>
      <BookingsContent />
    </ProtectedRoute>
  );
}
