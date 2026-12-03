'use client';

import React, { Suspense, useState, useEffect, useMemo, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { useAuth } from '@/hooks/useAuth';
import Header from '@/components/ui/Header';
import Footer from '@/components/ui/Footer';
import { BookingReceipt } from '@/components/pos/BookingReceipt';
import {
  cancelPosBooking,
  fetchPosBookingDetail,
  recordOfflinePayment,
} from '@/lib/api/pos';
import type { AssistedBookingResponse, OfflinePaymentMethod } from '@/types/pos';
import { formatPaise } from '@/lib/calendar/timezone';

function newPayKey(): string {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `pay-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function StaffBookingDetailInner() {
  const params = useParams();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const bookingId = String(params?.bookingId || '');
  const memberships = useMemo(() => user?.memberships || [], [user?.memberships]);
  const queryTenantId = searchParams.get('tenantId') || memberships[0]?.tenantId || '';

  const [booking, setBooking] = useState<AssistedBookingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [method, setMethod] = useState<OfflinePaymentMethod>('CASH');
  const [amountRupees, setAmountRupees] = useState('');
  const [upiRef, setUpiRef] = useState('');
  const [payNotes, setPayNotes] = useState('');
  const [paying, setPaying] = useState(false);

  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const payIdempotencyRef = useRef<string>(newPayKey());

  const loadDetail = useCallback(async () => {
    if (!queryTenantId || !bookingId) return;
    setLoading(true);
    setError(null);
    const res = await fetchPosBookingDetail(queryTenantId, bookingId);
    if (res.ok) {
      setBooking(res.data);
      if (res.data.outstandingPaise > 0) {
        setAmountRupees(String(res.data.outstandingPaise / 100));
      }
    } else {
      setError(res.error || 'Failed to load booking detail.');
    }
    setLoading(false);
  }, [queryTenantId, bookingId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking) return;
    setError(null);
    setPaying(true);

    const amountPaise = Math.round(Number(amountRupees || 0) * 100);
    const res = await recordOfflinePayment(
      booking.tenantId,
      booking.bookingId,
      {
        method,
        amountPaise,
        currency: 'INR',
        externalTransactionRef: method === 'UPI_OFFLINE' ? upiRef || null : null,
        notes: payNotes || null,
      },
      payIdempotencyRef.current
    );
    setPaying(false);

    if (res.ok) {
      setBooking(res.data);
      setUpiRef('');
      setPayNotes('');
      setAmountRupees(
        res.data.outstandingPaise > 0 ? String(res.data.outstandingPaise / 100) : ''
      );
      payIdempotencyRef.current = newPayKey();
    } else {
      setError(res.error || 'Failed to record offline payment.');
    }
  };

  const handleCancel = async () => {
    if (!booking) return;
    setError(null);
    setCancelling(true);
    const res = await cancelPosBooking(booking.tenantId, booking.bookingId, {
      reason: cancelReason || 'Cancelled from POS',
    });
    setCancelling(false);
    if (res.ok) {
      setBooking(res.data);
    } else {
      setError(res.error || 'Failed to cancel booking.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between print:hidden">
        <Link href="/staff/bookings" className="text-xs font-semibold text-brand-700 hover:underline">
          ← Back to Booking History
        </Link>
        <Link href="/staff/pos" className="text-xs font-semibold text-gray-700 hover:underline">
          POS Terminal
        </Link>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
          {error}
        </div>
      )}

      {loading && !booking ? (
        <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-xs text-gray-400">
          Loading booking details...
        </div>
      ) : booking ? (
        <>
          <BookingReceipt booking={booking} />

          {booking.canRecordPayment && booking.outstandingPaise > 0 && (
            <form
              onSubmit={handleRecordPayment}
              className="bg-white rounded-xl border border-gray-200 p-5 shadow-xs space-y-3 print:hidden"
            >
              <h3 className="text-sm font-bold text-gray-900">
                Record Offline Payment (Remaining Balance: {formatPaise(booking.outstandingPaise)})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">Method</label>
                  <select
                    value={method}
                    onChange={(e) => {
                      setMethod(e.target.value as OfflinePaymentMethod);
                      payIdempotencyRef.current = newPayKey();
                    }}
                    className="w-full rounded-lg border border-gray-300 px-2.5 py-2"
                  >
                    <option value="CASH">Cash (Staff Recorded)</option>
                    <option value="UPI_OFFLINE">Offline UPI (External)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">Amount (₹)</label>
                  <input
                    type="number"
                    min="1"
                    max={booking.outstandingPaise / 100}
                    step="1"
                    required
                    value={amountRupees}
                    onChange={(e) => {
                      setAmountRupees(e.target.value);
                      payIdempotencyRef.current = newPayKey();
                    }}
                    className="w-full rounded-lg border border-gray-300 px-2.5 py-2"
                  />
                </div>
                {method === 'UPI_OFFLINE' && (
                  <div>
                    <label className="block font-semibold text-gray-600 mb-1">UPI Reference</label>
                    <input
                      type="text"
                      value={upiRef}
                      onChange={(e) => setUpiRef(e.target.value)}
                      placeholder="UTR / Txn Ref"
                      className="w-full rounded-lg border border-gray-300 px-2.5 py-2"
                    />
                  </div>
                )}
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">Notes</label>
                  <input
                    type="text"
                    value={payNotes}
                    onChange={(e) => setPayNotes(e.target.value)}
                    placeholder="Balance payment note"
                    className="w-full rounded-lg border border-gray-300 px-2.5 py-2"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={paying}
                className="px-4 py-2 rounded-lg bg-emerald-700 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                {paying ? 'Recording...' : 'Record Offline Payment'}
              </button>
            </form>
          )}

          {booking.cancellable && (
            <div className="bg-white rounded-xl border border-red-200 p-5 space-y-3 print:hidden">
              <h3 className="text-sm font-bold text-red-900">Cancel Unpaid Reservation</h3>
              <p className="text-xs text-gray-600">
                Releases the interval in the authoritative calendar immediately. Only unpaid reservations can be cancelled before Milestone 9 refunds.
              </p>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Cancellation reason"
                  className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={handleCancel}
                  className="px-4 py-2 rounded-lg bg-red-600 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {cancelling ? 'Cancelling...' : 'Cancel Reservation'}
                </button>
              </div>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}

export default function StaffBookingDetailPage() {
  return (
    <ProtectedRoute allowedRoles={['GROUND_STAFF', 'VENUE_MANAGER', 'VENUE_OWNER', 'PLATFORM_ADMIN']}>
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Header />
        <main className="flex-grow max-w-4xl w-full mx-auto px-4 py-6">
          <Suspense fallback={<div className="text-xs text-gray-400 p-6">Loading...</div>}>
            <StaffBookingDetailInner />
          </Suspense>
        </main>
        <Footer />
      </div>
    </ProtectedRoute>
  );
}
