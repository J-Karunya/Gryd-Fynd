'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  fetchPublicVenue,
  VenueDetailDto,
  PublicGroundDto,
} from '@/lib/api/discovery';
import { fetchGroundAvailability } from '@/lib/api/availability';
import { GroundAvailabilityResponse } from '@/types/availability';
import Header from '@/components/ui/Header';
import Footer from '@/components/ui/Footer';
import { useAuthContext } from '@/providers/AuthProvider';
import { AvailabilityGrid } from '@/components/availability/AvailabilityGrid';
import { AvailabilityLegend } from '@/components/availability/AvailabilityLegend';
import { DateSelector } from '@/components/availability/DateSelector';

function formatDateParam(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function VenueDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { isAuthenticated } = useAuthContext();
  const venueId = params?.venueId as string;

  const [venue, setVenue] = useState<VenueDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedGround, setSelectedGround] = useState<PublicGroundDto | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [availability, setAvailability] = useState<GroundAvailabilityResponse | null>(null);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState('');
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [venue?.coverImageUrl]);

  useEffect(() => {
    if (!venueId) return;
    fetchPublicVenue(venueId)
      .then(data => {
        setVenue(data);
        if (data.grounds && data.grounds.length > 0) {
          setSelectedGround(data.grounds[0]);
        }
      })
      .catch(() => setError('Venue not found or no longer available.'))
      .finally(() => setLoading(false));
  }, [venueId]);

  const loadAvailability = useCallback(async () => {
    if (!selectedGround) return;
    setSlotsLoading(true);
    setSlotsError('');
    const dateStr = formatDateParam(selectedDate);
    const res = await fetchGroundAvailability(selectedGround.groundId, dateStr);
    if (res.ok && res.data) {
      setAvailability(res.data);
    } else if (!res.ok) {
      setSlotsError(res.error || 'Failed to load slots');
      setAvailability(null);
    }
    setSlotsLoading(false);
  }, [selectedGround, selectedDate]);

  useEffect(() => {
    loadAvailability();
  }, [loadAvailability]);

  if (loading) {
    return (
      <div className="flex flex-col min-h-screen">
        <Header />
        <main className="flex-1 max-w-5xl mx-auto px-4 py-10 w-full">
          <div className="animate-pulse space-y-4">
            <div className="h-72 bg-gray-200 rounded-2xl" />
            <div className="h-8 bg-gray-200 rounded w-1/2" />
            <div className="h-4 bg-gray-200 rounded w-1/3" />
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !venue) {
    return (
      <div className="flex flex-col min-h-screen">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center py-20">
            <span className="text-5xl">🏟️</span>
            <p className="mt-4 font-semibold text-gray-700">{error || 'Venue not found'}</p>
            <button onClick={() => router.back()} className="mt-4 btn-secondary text-sm px-6 py-2">
              ← Go Back
            </button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      <Header />
      <main className="flex-1 max-w-5xl mx-auto px-4 py-8 w-full animate-fade-up">
        {/* Cover image */}
        <div className="relative h-72 rounded-2xl overflow-hidden bg-gradient-to-br from-brand-100 to-brand-200 mb-6 shadow-md border border-slate-200/70 group">
          {venue.coverImageUrl && !imgError ? (
            <img
              src={venue.coverImageUrl}
              alt={venue.venueName}
              onError={() => setImgError(true)}
              className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500 ease-out"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="text-7xl">🏟️</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left — venue info */}
          <div className="lg:col-span-2 space-y-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{venue.venueName}</h1>
              <p className="text-gray-500 mt-1">📍 {venue.addressLine1}, {venue.city}, {venue.state}</p>
              {venue.contactPhone && (
                <p className="text-gray-500 text-sm mt-0.5">📞 {venue.contactPhone}</p>
              )}
            </div>

            {venue.description && (
              <p className="text-gray-600 leading-relaxed">{venue.description}</p>
            )}

            {/* Sports */}
            {venue.supportedSports.length > 0 && (
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Sports</h3>
                <div className="flex flex-wrap gap-2">
                  {venue.supportedSports.map(s => (
                    <span key={s} className="bg-brand-50 text-brand-700 text-sm px-3 py-1 rounded-full font-medium">{s}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Amenities */}
            {venue.amenities.length > 0 && (
              <div>
                <h3 className="font-semibold text-slate-900 mb-2">Amenities</h3>
                <div className="flex flex-wrap gap-2">
                  {venue.amenities.map(a => (
                    <span key={a} className="bg-blue-50 text-blue-700 border border-blue-100 text-sm px-3 py-1 rounded-full font-medium">{a}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Ground selector */}
            {venue.grounds.length > 0 && (
              <div>
                <h3 className="font-semibold text-slate-900 mb-3">Select a Ground</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {venue.grounds.map(g => (
                    <button
                      key={g.groundId}
                      onClick={() => setSelectedGround(g)}
                      className={`text-left p-3.5 rounded-xl border transition-all duration-200 ${
                        selectedGround?.groundId === g.groundId
                          ? 'border-brand-500 bg-brand-50 shadow-sm ring-1 ring-brand-500/30'
                          : 'border-slate-200 bg-white hover:border-brand-300 hover:shadow-sm'
                      }`}
                    >
                      <div className="font-semibold text-sm text-slate-900">{g.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{g.sport} · {g.slotDurationMinutes} min slots</div>
                      {g.startingPriceDisplay && (
                        <div className="text-xs text-brand-700 font-semibold mt-1">from {g.startingPriceDisplay}</div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right — availability / booking panel */}
          <div>
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 sticky top-20 space-y-4">
              <h3 className="font-semibold text-gray-900">Book a Slot</h3>

              {!isAuthenticated && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-700">
                  <Link
                    href="/login"
                    onClick={() => {
                      if (typeof window !== 'undefined') {
                        sessionStorage.setItem('returnUrl', `/venues/${venueId}`);
                      }
                    }}
                    className="font-semibold underline hover:text-amber-900"
                  >
                    Sign in
                  </Link>{' '}
                  to reserve a slot. Browsing is always free.
                </div>
              )}

              {selectedGround ? (
                <>
                  <p className="text-xs text-gray-500">
                    Ground: <strong>{selectedGround.name}</strong>
                  </p>

                  <DateSelector date={selectedDate} onChange={setSelectedDate} />

                  <AvailabilityLegend />

                  {slotsLoading ? (
                    <div className="py-6 text-center text-sm text-gray-500">
                      <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-brand-600 border-t-transparent mb-2" />
                      Loading slots...
                    </div>
                  ) : slotsError ? (
                    <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg p-2">
                      {slotsError}
                    </div>
                  ) : availability ? (
                    <AvailabilityGrid
                      availability={availability}
                      groundId={selectedGround.groundId}
                      venueId={venueId}
                      onSlotConflict={(msg) => {
                        setSlotsError(msg + ' — Availability has been refreshed.');
                        loadAvailability();
                      }}
                    />
                  ) : null}
                </>
              ) : (
                <p className="text-sm text-gray-400">Select a ground to view available slots</p>
              )}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
