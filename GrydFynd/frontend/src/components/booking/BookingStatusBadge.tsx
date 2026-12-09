'use client';

import React from 'react';
import type { BookingResponse, BookingStatus } from '@/types/booking';

interface BookingStatusBadgeProps {
  status: BookingStatus;
}

const STATUS_CONFIG: Record<BookingStatus, { label: string; classes: string; dot: string }> = {
  HELD:            { label: 'Hold Active',     classes: 'bg-amber-50 text-amber-800 border-amber-200',     dot: 'bg-amber-500' },
  PAYMENT_PENDING: { label: 'Payment Pending', classes: 'bg-blue-50 text-blue-700 border-blue-200',       dot: 'bg-blue-500' },
  CONFIRMED:       { label: 'Confirmed',       classes: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  CANCELLED:       { label: 'Cancelled',       classes: 'bg-red-50 text-red-700 border-red-200',          dot: 'bg-red-500' },
  EXPIRED:         { label: 'Expired',         classes: 'bg-slate-100 text-slate-600 border-slate-200',   dot: 'bg-slate-400' },
};

export function BookingStatusBadge({ status }: BookingStatusBadgeProps) {
  const config = STATUS_CONFIG[status] ?? {
    label: status,
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
    dot: 'bg-slate-400',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${config.classes}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} aria-hidden="true" />
      {config.label}
    </span>
  );
}
