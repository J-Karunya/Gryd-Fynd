'use client';

import React from 'react';
import type { CalendarSummary as CalendarSummaryData } from '@/types/calendar';
import { formatMinutesAsHours } from '@/lib/calendar/timezone';
import {
  CalendarIcon,
  ChartBarIcon,
  CheckCircleIcon,
  ClockIcon,
  CreditCardIcon,
  WrenchIcon,
} from '@/components/ui/Icons';

interface CalendarSummaryProps {
  summary: CalendarSummaryData | null;
  isLoading?: boolean;
}

export function CalendarSummary({ summary, isLoading }: CalendarSummaryProps) {
  if (isLoading && !summary) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        {[...Array(6)].map((_, idx) => (
          <div key={idx} className="h-20 rounded-2xl bg-white border border-slate-200 animate-pulse p-4" />
        ))}
      </div>
    );
  }

  if (!summary) return null;

  const cards = [
    {
      label: 'Confirmed',
      value: String(summary.confirmedCount),
      sub: `${formatMinutesAsHours(summary.confirmedOperatingMinutes)} booked`,
      accent: 'text-emerald-800 bg-emerald-50/80 border-emerald-200/80',
      icon: <CheckCircleIcon className="w-4 h-4 text-emerald-600" />,
    },
    {
      label: 'Active Holds',
      value: String(summary.heldCount),
      sub: `${formatMinutesAsHours(summary.heldOperatingMinutes)} held`,
      accent: 'text-amber-800 bg-amber-50/80 border-amber-200/80',
      icon: <ClockIcon className="w-4 h-4 text-amber-600" />,
    },
    {
      label: 'Payment Pending',
      value: String(summary.paymentPendingCount),
      sub: `${formatMinutesAsHours(summary.paymentPendingOperatingMinutes)} due`,
      accent: 'text-blue-800 bg-blue-50/80 border-blue-200/80',
      icon: <CreditCardIcon className="w-4 h-4 text-blue-600" />,
    },
    {
      label: 'Maintenance',
      value: String(summary.maintenanceCount),
      sub: `${formatMinutesAsHours(summary.maintenanceOperatingMinutes)} blocked`,
      accent: 'text-red-800 bg-red-50/80 border-red-200/80',
      icon: <WrenchIcon className="w-4 h-4 text-red-600" />,
    },
    {
      label: 'Open Op. Hours',
      value: formatMinutesAsHours(summary.availableOperatingMinutes),
      sub: `of ${formatMinutesAsHours(summary.scheduledOperatingMinutes)} open`,
      accent: 'text-slate-800 bg-white border-slate-200/80',
      icon: <CalendarIcon className="w-4 h-4 text-slate-500" />,
    },
    {
      label: 'Utilization',
      value: `${summary.utilizationPercentage.toFixed(1)}%`,
      sub: `${summary.groundCount} ground${summary.groundCount === 1 ? '' : 's'} active`,
      accent: 'text-brand-800 bg-brand-50/80 border-brand-200/80',
      icon: <ChartBarIcon className="w-4 h-4 text-brand-600" />,
    },
  ];

  return (
    <section aria-label="Operational calendar summary" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      {cards.map((card) => (
        <div
          key={card.label}
          className={`rounded-2xl border px-3.5 py-3 shadow-xs ${card.accent}`}
        >
          <div className="flex items-center justify-between gap-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide opacity-80">{card.label}</p>
            {card.icon}
          </div>
          <p className="text-xl font-bold mt-1">{card.value}</p>
          <p className="text-[11px] opacity-75 mt-0.5">{card.sub}</p>
        </div>
      ))}
    </section>
  );
}
