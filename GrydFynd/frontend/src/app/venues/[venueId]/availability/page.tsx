'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { fetchVenue } from '@/lib/api/venues';
import { fetchVenueGrounds } from '@/lib/api/grounds';
import { fetchGroundAvailability } from '@/lib/api/availability';
import { Venue, Ground } from '@/types/venue';
import { GroundAvailabilityResponse } from '@/types/availability';
import Header from '@/components/ui/Header';
import Footer from '@/components/ui/Footer';
import { AvailabilityGrid } from '@/components/availability/AvailabilityGrid';
import { AvailabilityLegend } from '@/components/availability/AvailabilityLegend';
import { DateSelector } from '@/components/availability/DateSelector';

export default function PublicVenueAvailabilityPage() {
  const params = useParams();
  const venueId = params.venueId as string;

  const [venue, setVenue] = useState<Venue | null>(null);
  const [grounds, setGrounds] = useState<Ground[]>([]);
  const [selectedGroundId, setSelectedGroundId] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [availability, setAvailability] = useState<GroundAvailabilityResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSlotLoading, setIsSlotLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function init() {
      setIsLoading(true);
      const [venueRes, groundsRes] = await Promise.all([
        fetchVenue(venueId),
        fetchVenueGrounds(venueId),
      ]);

      if (venueRes.ok && venueRes.data) {
        setVenue(venueRes.data);
      }
      if (groundsRes.ok && groundsRes.data) {
        const active = groundsRes.data.filter((g) => g.groundStatus === 'ACTIVE');
        setGrounds(active);
        if (active.length > 0) {
          setSelectedGroundId(active[0].id);
        }
      }
      setIsLoading(false);
    }
    if (venueId) {
      init();
    }
  }, [venueId]);

  const formatDateParam = (d: Date): string => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const loadAvailability = useCallback(async () => {
    if (!selectedGroundId) return;
    setIsSlotLoading(true);
    setError(null);
    const dateStr = formatDateParam(selectedDate);
    const res = await fetchGroundAvailability(selectedGroundId, dateStr);
    if (res.ok && res.data) {
      setAvailability(res.data);
    } else if (!res.ok) {
      setError(res.error || 'Failed to load availability');
      setAvailability(null);
    }
    setIsSlotLoading(false);
  }, [selectedGroundId, selectedDate]);

  useEffect(() => {
    loadAvailability();
  }, [loadAvailability]);

  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <Header />
      <main className="flex-1 py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6">
            <h1 className="text-3xl font-extrabold text-gray-900">
              {venue ? venue.name : 'Sports Facility'} — Bookings & Availability
            </h1>
            {venue && (
              <p className="mt-1 text-sm text-gray-600">
                {venue.addressLine1}, {venue.city}, {venue.state}
              </p>
            )}
          </div>

          {isLoading ? (
            <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-gray-500 shadow-sm">
              Loading facility details...
            </div>
          ) : grounds.length === 0 ? (
            <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-gray-500 shadow-sm">
              <p className="text-base font-medium text-gray-700">No bookable courts or grounds currently available.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Controls bar */}
              <div className="flex flex-col gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-3">
                  <label htmlFor="publicGroundSelect" className="text-sm font-semibold text-gray-700">
                    Select Court/Ground:
                  </label>
                  <select
                    id="publicGroundSelect"
                    value={selectedGroundId}
                    onChange={(e) => setSelectedGroundId(e.target.value)}
                    className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-800 focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
                  >
                    {grounds.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name} ({g.sport?.name ?? 'Sport'})
                      </option>
                    ))}
                  </select>
                </div>

                <DateSelector
                  date={selectedDate}
                  onChange={(d) => setSelectedDate(d)}
                />
              </div>

              {/* Legend */}
              <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                <AvailabilityLegend />
              </div>

              {/* Grid */}
              <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                {isSlotLoading ? (
                  <div className="py-12 text-center text-gray-500">
                    <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-green-600 border-t-transparent mb-3" />
                    Finding available slots...
                  </div>
                ) : error ? (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-center text-sm text-red-700">
                    {error}
                  </div>
                ) : availability ? (
                  <div>
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
                      <div>
                        <h2 className="text-lg font-bold text-gray-900">{availability.groundName}</h2>
                        <p className="text-xs text-gray-500">
                          All times shown in {availability.timezone}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-bold text-green-700">
                          {availability.availableSlots}
                        </span>
                        <span className="text-sm text-gray-500"> / {availability.totalSlots} Slots Open</span>
                      </div>
                    </div>
                    <AvailabilityGrid availability={availability} groundId={selectedGroundId} venueId={venueId} />
                  </div>
                ) : null}
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

