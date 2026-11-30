'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { BookingSummary } from '@/components/booking/BookingSummary';
import { HoldCountdown } from '@/components/booking/HoldCountdown';
import { BookingStatusBadge } from '@/components/booking/BookingStatusBadge';
import { CancellationDialog } from '@/components/booking/CancellationDialog';
import { fetchBookingDetail, confirmBooking, cancelBooking } from '@/lib/api/bookings';
import type { BookingResponse } from '@/types/booking';
import Header from '@/components/ui/Header';
import Footer from '@/components/ui/Footer';

export default function CheckoutPage() {
  const params = useParams();
  const router = useRouter();
  const bookingId = params.bookingId as string;

  const [booking, setBooking] = useState<BookingResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isActing, setIsActing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCancel, setShowCancel] = useState(false);
  const [holdExpired, setHoldExpired] = useState(false);

  const loadBooking = useCallback(async () => {
    if (!bookingId) return;
    const res = await fetchBookingDetail(bookingId);
    if (res.ok && res.data) {
      setBooking(res.data);
      if (res.data.bookingStatus === 'EXPIRED') setHoldExpired(true);
    } else if (!res.ok) {
      setError(res.error ?? 'Failed to load booking');
    }
    setIsLoading(false);
  }, [bookingId]);

  useEffect(() => {
    loadBooking();
  }, [loadBooking]);

  const handleConfirm = async () => {
    if (!booking) return;
    setIsActing(true);
    setError(null);
    const res = await confirmBooking(booking.bookingId);
    if (res.ok && res.data) {
      setBooking(res.data);
    } else if (!res.ok) {
      setError(res.error ?? 'Confirmation failed');
    }
    setIsActing(false);
  };

  const handleCancel = async (reason: string) => {
    if (!booking) return;
    setIsActing(true);
    setShowCancel(false);
    const res = await cancelBooking(booking.bookingId, reason);
    if (res.ok && res.data) {
      setBooking(res.data);
    } else if (!res.ok) {
      setError(res.error ?? 'Cancellation failed');
    }
    setIsActing(false);
  };

  return (
    <ProtectedRoute>
      <div className="flex min-h-screen flex-col bg-gray-50">
        <Header />
        <main className="flex-1 py-8">
          <div className="mx-auto max-w-xl px-4 sm:px-6">
            <div className="mb-6">
              <button
                onClick={() => router.push('/bookings')}
                className="text-sm text-green-700 hover:underline"
              >
                ← My Bookings
              </button>
              <h1 className="mt-2 text-2xl font-extrabold text-gray-900">Checkout</h1>
            </div>

            {isLoading ? (
              <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-gray-500">
                Loading booking...
              </div>
            ) : error ? (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {error}
              </div>
            ) : booking ? (
              <div className="space-y-5">
                {/* Status + countdown */}
                <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-5 py-4 shadow-sm">
                  <BookingStatusBadge status={booking.bookingStatus} />
                  {booking.bookingStatus === 'HELD' && booking.expiresAt && booking.serverTime && (
                    <HoldCountdown
                      expiresAt={booking.expiresAt}
                      serverTime={booking.serverTime}
                      onExpired={() => {
                        setHoldExpired(true);
                        loadBooking();
                      }}
                    />
                  )}
                </div>

                {holdExpired && booking.bookingStatus === 'HELD' && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 font-medium">
                    Your hold has expired. Please go back and select a new slot.
                  </div>
                )}

                {/* Summary card */}
                <BookingSummary booking={booking} />

                {/* Actions */}
                {booking.bookingStatus === 'HELD' && !holdExpired && (
                  <div className="space-y-3">
                    <button
                      onClick={handleConfirm}
                      disabled={isActing}
                      className="w-full rounded-xl bg-green-600 py-3 text-base font-bold text-white hover:bg-green-700 disabled:opacity-50 transition-colors"
                    >
                      {isActing ? 'Confirming...' : `Confirm Booking — ${booking.priceDisplay}`}
                    </button>
                    <p className="text-center text-xs text-gray-400">
                      (Dev mode: direct confirmation enabled)
                    </p>
                    <button
                      onClick={() => setShowCancel(true)}
                      disabled={isActing}
                      className="w-full rounded-xl border border-red-300 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      Release Hold
                    </button>
                  </div>
                )}

                {booking.bookingStatus === 'CONFIRMED' && (
                  <div className="space-y-3">
                    <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-center">
                      <p className="text-sm font-bold text-green-800">Booking Confirmed ✓</p>
                      <p className="text-xs text-green-600 mt-1">
                        Reference: <span className="font-mono font-bold">{booking.bookingReference}</span>
                      </p>
                    </div>
                    <button
                      onClick={() => setShowCancel(true)}
                      disabled={isActing}
                      className="w-full rounded-xl border border-red-300 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      Cancel Booking
                    </button>
                  </div>
                )}

                {(booking.bookingStatus === 'CANCELLED' || booking.bookingStatus === 'EXPIRED') && (
                  <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-center">
                    <p className="text-sm font-medium text-gray-600">
                      {booking.bookingStatus === 'CANCELLED'
                        ? 'This booking has been cancelled.'
                        : 'This hold has expired.'}
                    </p>
                    <button
                      onClick={() => router.push(`/venues/${booking.venueId}/availability`)}
                      className="mt-3 inline-block rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700"
                    >
                      Book Again
                    </button>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </main>
        <Footer />

        <CancellationDialog
          open={showCancel}
          onClose={() => setShowCancel(false)}
          onConfirm={handleCancel}
          isLoading={isActing}
        />
      </div>
    </ProtectedRoute>
  );
}
