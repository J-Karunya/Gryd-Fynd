'use client';

import type { SlotDto, SlotStatus } from '@/types/availability';

interface SlotCardProps {
  slot: SlotDto;
  timezone: string;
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

export function SlotCard({ slot, timezone }: SlotCardProps) {
  const startLabel = formatTime(slot.startTime, timezone);
  const endLabel   = formatTime(slot.endTime,   timezone);

  return (
    <div
      className={`rounded-lg border-2 p-3 transition-all ${STATUS_STYLES[slot.status]}`}
      title={`${startLabel} – ${endLabel}: ${STATUS_LABELS[slot.status]}`}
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
        {STATUS_LABELS[slot.status]}
      </span>
    </div>
  );
}
