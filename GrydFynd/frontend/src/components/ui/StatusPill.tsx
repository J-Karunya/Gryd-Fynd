import React from 'react';
import { formatStatusLabel } from '@/lib/formatLabels';

type Tone = 'emerald' | 'amber' | 'blue' | 'red' | 'slate' | 'indigo';

const TONE_CLASSES: Record<Tone, string> = {
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  blue: 'bg-blue-50 text-blue-700 border-blue-200',
  red: 'bg-red-50 text-red-700 border-red-200',
  indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
};

const DOT_CLASSES: Record<Tone, string> = {
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  blue: 'bg-blue-500',
  red: 'bg-red-500',
  indigo: 'bg-indigo-500',
  slate: 'bg-slate-400',
};

function inferTone(raw: string): Tone {
  const s = raw.toUpperCase();
  if (['ACTIVE', 'CONFIRMED', 'PAID', 'PROCESSED', 'GENERATED', 'APPROVED', 'RECOGNIZED', 'ELIGIBLE', 'SETTLED', 'OPEN', 'COMPLETED'].includes(s)) {
    return 'emerald';
  }
  if (['PARTIALLY_PAID', 'UNDER_REVIEW', 'PROCESSING', 'IN_BATCH', 'PENDING_ELIGIBILITY', 'PENDING', 'FULL'].includes(s)) {
    return 'blue';
  }
  if (['HELD', 'PAYMENT_PENDING', 'UNPAID', 'DRAFT', 'REQUESTED', 'PAUSED', 'CLOSED', 'MAINTENANCE', 'RECONCILIATION_REQUIRED', 'PARTIALLY_REVERSED'].includes(s)) {
    return 'amber';
  }
  if (['FAILED', 'CANCELLED', 'INELIGIBLE', 'REVERSED', 'EXPIRED'].includes(s)) {
    return 'red';
  }
  return 'slate';
}

interface StatusPillProps {
  value: string | null | undefined;
  tone?: Tone;
  showDot?: boolean;
  className?: string;
}

/** Displays a readable status badge without raw underscore enum formatting. */
export function StatusPill({ value, tone, showDot = true, className = '' }: StatusPillProps) {
  const safeValue = value || '';
  const resolvedTone = tone || inferTone(safeValue);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold leading-tight whitespace-nowrap ${TONE_CLASSES[resolvedTone]} ${className}`}
    >
      {showDot && <span className={`w-1.5 h-1.5 rounded-full ${DOT_CLASSES[resolvedTone]}`} aria-hidden="true" />}
      {formatStatusLabel(value)}
    </span>
  );
}
