'use client';

import React from 'react';
import type { PosDailySummaryResponse } from '@/types/pos';
import { formatPaise } from '@/lib/calendar/timezone';

interface PosDailySummaryProps {
  summary: PosDailySummaryResponse | null;
  isLoading: boolean;
}

export function PosDailySummary({ summary, isLoading }: PosDailySummaryProps) {
  if (isLoading && !summary) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-4 text-xs text-gray-400">
        Loading daily operational summary...
      </div>
    );
  }
  if (!summary) return null;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            Daily Operations Summary — {summary.venueName} ({summary.date})
          </h3>
          <p className="text-[11px] text-slate-500">
            Bookings recorded vs. matches scheduled for {summary.date}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 text-xs">
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/60">
          <span className="text-slate-500 font-medium">Desk &amp; Phone</span>
          <p className="text-base font-bold text-slate-900 mt-0.5">{summary.createdAssistedBookingsCount}</p>
          <span className="text-[10px] text-slate-500">
            {summary.createdWalkInCount} walk-in · {summary.createdPhoneCount} phone · {summary.createdWhatsAppCount} WA
          </span>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/60">
          <span className="text-slate-500 font-medium">Online Bookings</span>
          <p className="text-base font-bold text-slate-900 mt-0.5">{summary.createdOnlineBookingsCount}</p>
        </div>
        <div className="p-3 rounded-xl bg-emerald-50/80 border border-emerald-200/70">
          <span className="text-emerald-700 font-medium">Confirmed Today</span>
          <p className="text-base font-bold text-emerald-900 mt-0.5">{summary.scheduledConfirmedCount}</p>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/60">
          <span className="text-slate-500 font-medium">Cancelled</span>
          <p className="text-base font-bold text-slate-700 mt-0.5">{summary.scheduledCancelledCount}</p>
        </div>

        {summary.financialsVisible && (
          <>
            <div className="p-3 rounded-xl bg-brand-50/80 border border-brand-200/70">
              <span className="text-brand-700 font-medium">Collected Today</span>
              <p className="text-base font-bold text-brand-900 mt-0.5">
                {formatPaise(summary.paymentsReceivedTodayTotalPaise ?? 0)}
              </p>
              <span className="text-[10px] text-brand-700">
                Cash {formatPaise(summary.paymentsReceivedTodayCashPaise ?? 0)} · UPI {formatPaise(summary.paymentsReceivedTodayUpiOfflinePaise ?? 0)}
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-100">
              <span className="text-amber-800">Scheduled Outstanding</span>
              <p className="text-base font-bold text-amber-900 mt-0.5">
                {formatPaise(summary.scheduledOutstandingBalancePaise ?? 0)}
              </p>
              <span className="text-[10px] text-amber-800">
                Value {formatPaise(summary.scheduledConfirmedBookingValuePaise ?? 0)}
              </span>
            </div>
          </>
        )}
      </div>

      {summary.financialsVisible && summary.paymentBasisDisclaimer && (
        <p className="text-[11px] text-gray-500">{summary.paymentBasisDisclaimer}</p>
      )}
    </div>
  );
}
