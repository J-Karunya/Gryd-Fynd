'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { SlotDto, SlotStatus } from '@/types/availability';
import { createHold } from '@/lib/api/bookings';
import { useAuth } from '@/hooks/useAuth';

interface SlotCardProps {
  slot: SlotDto;
  timezone: string;
  groundId?: string;        // passed for booking flow
  venueId?: string;         // for redirect after hold
  onSlotConflict?: (message: string) => void;
}

const STATUS_STYLES: Record<SlotStatus, string> = {
  AVAILABLE:   'bg-green-50 border-green-300 hover:bg-green-100 cursor-pointer',
  UNAVAILABLE: 'bg-red-50 border-red-300 opacity-70 cursor-not-allowed',
  CLOSED:      'bg-gray-100 border-gray-200 opacity-50 cursor-not-allowed',
  UNPRICED:    'bg-yellow-50 border-yellow-300 opacity-70 cursor-not-allowed',
  PAST:        'bg-gray-50 border-gray-200 opacity-40 cursor-not-allowed',
};

const STATUS_LABELS: Record<SlotStatus, string> = {
  AVAILABLE:   'Available',
  UNAVAILABLE: 'Booked',
  CLOSED:      'Closed',
  UNPRICED:    'No Price',
  PAST:        'Past',
};

function formatTime(isoString: string, timezone: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: timezone,
  }).format(new Date(isoString));
}

export function SlotCard({ slot, timezone, groundId, venueId, onSlotConflict }: SlotCardProps) {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [isBooking, setIsBooking] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  const startLabel = formatTime(slot.startTime, timezone);
  const endLabel   = formatTime(slot.endTime,   timezone);

  const handleClick = async () => {
    if (slot.status !== 'AVAILABLE' || !groundId || isBooking) return;

    if (!isAuthenticated) {
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('returnUrl', window.location.pathname + window.location.search);
      }
      router.push('/login');
      return;
    }

    setIsBooking(true);
    setBookingError(null);

    // Generate a client-side idempotency key for this hold attempt
    const idempotencyKey = `${groundId}-${slot.startTime}-${Date.now()}`;

    const res = await createHold(
      { groundId, startTime: slot.startTime, endTime: slot.endTime },
      idempotencyKey
    );

    if (res.ok && res.data) {
      router.push(`/checkout/${res.data.bookingId}`);
    } else if (!res.ok) {
      const msg = res.error ?? 'Failed to book slot';
      setBookingError(msg);
      setIsBooking(false);
      if (onSlotConflict) {
        onSlotConflict(msg);
      }
    }
  };

  return (
    <div
      className={`rounded-lg border-2 p-3 transition-all ${STATUS_STYLES[slot.status]} ${
        isBooking ? 'opacity-60 animate-pulse' : ''
      }`}
      title={`${startLabel} – ${endLabel}: ${STATUS_LABELS[slot.status]}`}
      onClick={handleClick}
      role={slot.status === 'AVAILABLE' && groundId ? 'button' : undefined}
      tabIndex={slot.status === 'AVAILABLE' && groundId ? 0 : undefined}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleClick(); }}
    >
      <p className="text-xs font-semibold text-gray-700">
        {startLabel} – {endLabel}
      </p>
      {slot.status === 'AVAILABLE' && slot.priceDisplay && (
        <p className="mt-1 text-sm font-bold text-green-700">{slot.priceDisplay}</p>
      )}
      <span className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-medium ${
        slot.status === 'AVAILABLE'
          ? 'bg-green-200 text-green-800'
          : 'bg-gray-200 text-gray-600'
      }`}>
        {isBooking ? 'Booking...' : STATUS_LABELS[slot.status]}
      </span>
      {bookingError && (
        <p className="mt-1 text-[10px] text-red-600 font-medium">{bookingError}</p>
      )}
    </div>
  );
}
