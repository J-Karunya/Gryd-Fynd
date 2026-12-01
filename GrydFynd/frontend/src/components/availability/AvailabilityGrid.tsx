'use client';

import type { GroundAvailabilityResponse } from '@/types/availability';
import { SlotCard } from './SlotCard';

interface AvailabilityGridProps {
  availability: GroundAvailabilityResponse;
  groundId?: string;    // pass to enable booking flow
  venueId?: string;
  onSlotConflict?: (message: string) => void;
}

export function AvailabilityGrid({ availability, groundId, venueId, onSlotConflict }: AvailabilityGridProps) {
  const { slots, timezone, availableSlots, totalSlots } = availability;

  if (slots.length === 0) {
    return (
      <div className="rounded-lg border border-gray-200 bg-gray-50 p-8 text-center text-gray-500">
        <p className="text-sm">This ground is closed on this day.</p>
      </div>
    );
  }

  return (
    <div>
      <p className="mb-3 text-sm text-gray-500">
        {availableSlots} of {totalSlots} slots available
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {slots.map((slot) => (
          <SlotCard
            key={slot.startTime}
            slot={slot}
            timezone={timezone}
            groundId={groundId}
            venueId={venueId}
            onSlotConflict={onSlotConflict}
          />
        ))}
      </div>
    </div>
  );
}
