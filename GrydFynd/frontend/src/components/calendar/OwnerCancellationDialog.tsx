'use client';

import React, { useState, useEffect } from 'react';
import { cancelCalendarReservation } from '@/lib/api/calendar';
import type { CalendarEventDetail } from '@/types/calendar';

interface OwnerCancellationDialogProps {
  tenantId: string;
  detail: CalendarEventDetail | null;
  onClose: () => void;
  onCancelled: () => void;
}

export function OwnerCancellationDialog({
  tenantId,
  detail,
  onClose,
  onCancelled,
}: OwnerCancellationDialogProps) {
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (detail) {
      setReason('');
      setNotes('');
      setError(null);
      setIsSubmitting(false);
    }
  }, [detail]);

  if (!detail) return null;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    setError(null);

    const res = await cancelCalendarReservation(tenantId, detail.reservationId, {
      reason: reason.trim() || undefined,
      notes: notes.trim() || undefined,
    });

    if (res.ok) {
      setIsSubmitting(false);
      onCancelled();
      onClose();
    } else {
      setError(res.error || 'Failed to cancel booking.');
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Cancel Customer Reservation"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-gray-200">
        <h3 className="text-lg font-bold text-gray-900">
          Cancel Reservation {detail.bookingReference || ''}?
        </h3>
        <p className="text-xs text-gray-600 mt-1 mb-3">
          This transitions the reservation to <span className="font-semibold">CANCELLED</span>, releases the slot immediately, and preserves the booking audit record.
        </p>

        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-900">
          Note: Automated payment gateway refunds are scheduled for Milestone 9. No refund will be marked as completed here.
        </div>

        {error && (
          <div className="mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleConfirm} className="space-y-3 text-sm">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Cancellation Reason *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Heavy rain, Customer requested via phone"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-red-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Operational Notes (optional)
            </label>
            <textarea
              rows={2}
              placeholder="Staff notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm resize-none focus:border-red-400 focus:outline-none"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 rounded-lg border border-gray-300 py-2.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
            >
              Keep Reservation
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 rounded-lg bg-red-600 py-2.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >
              {isSubmitting ? 'Cancelling...' : 'Confirm Cancellation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
