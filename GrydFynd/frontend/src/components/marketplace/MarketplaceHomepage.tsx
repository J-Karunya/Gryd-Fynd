'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  fetchDiscoverySports,
  fetchDiscoveryCities,
  searchVenues,
  SportDto,
  VenueSummaryDto,
} from '@/lib/api/discovery';
import VenueCard from './VenueCard';
import {
  BuildingVenueIcon,
  CalendarIcon,
  SearchIcon,
  ShieldCheckIcon,
  SportBadgeIcon,
} from '@/components/ui/Icons';

export default function MarketplaceHomepage() {
  const router = useRouter();
  const [sports, setSports] = useState<SportDto[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [featuredVenues, setFeaturedVenues] = useState<VenueSummaryDto[]>([]);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState('');
  const [city, setCity] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const [sportsData, citiesData, venuesData] = await Promise.allSettled([
          fetchDiscoverySports(),
          fetchDiscoveryCities(),
          searchVenues({ size: 6, sort: 'RELEVANCE' }),
        ]);

        if (sportsData.status === 'fulfilled') setSports(sportsData.value);
        if (citiesData.status === 'fulfilled') setCities(citiesData.value);
        if (venuesData.status === 'fulfilled') setFeaturedVenues(venuesData.value.venues);
      } catch {
        // graceful failure — page still renders
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  function handleSearch() {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (city) params.set('city', city);
    router.push(`/search?${params.toString()}`);
  }

  function handleSportClick(sportName: string) {
    router.push(`/search?sport=${encodeURIComponent(sportName)}`);
  }

  return (
    <div className="bg-slate-50">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-900 text-white py-20 sm:py-24 px-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-25"
          style={{ backgroundImage: "url('/images/arena-multisport.jpg')" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-900/80 to-slate-950/90"
        />
        <div className="relative max-w-4xl mx-auto text-center animate-fade-up">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white mb-5 leading-tight tracking-tight">
            Book Sports Venues,{' '}
            <span className="text-brand-400">On Your Schedule</span>
          </h1>

          <p className="text-slate-300 text-base sm:text-lg max-w-2xl mx-auto mb-9 leading-relaxed">
            Find football turfs, box cricket nets, badminton courts, and swimming lanes across India with live slot pricing and instant confirmation.
          </p>

          {/* Search Bar */}
          <div className="bg-white rounded-2xl p-2.5 flex flex-col sm:flex-row gap-2.5 shadow-2xl shadow-black/30 max-w-3xl mx-auto border border-slate-200/80">
            <div className="relative flex-1 flex items-center">
              <SearchIcon className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
              <input
                type="text"
                placeholder="Search venues, turfs, or sports..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 text-sm text-slate-900 placeholder:text-slate-400 transition-shadow"
              />
            </div>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500 text-sm text-slate-800 bg-white min-w-[140px]"
            >
              <option value="">All Cities</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleSearch}
              className="btn-primary px-8 py-3 rounded-xl text-sm whitespace-nowrap"
            >
              Search Venues
            </button>
          </div>
        </div>
      </section>

      {/* Browse by Sport */}
      {sports.length > 0 && (
        <section id="browse-sports" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 scroll-mt-20">
          <div className="flex items-end justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Browse by Sport</h2>
              <p className="text-sm text-slate-500 mt-1">Select a sport to view nearby courts and available timings.</p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {sports.map((sport) => (
              <button
                key={sport.id}
                type="button"
                onClick={() => handleSportClick(sport.name)}
                className="group flex items-center gap-3 p-4 bg-white rounded-xl border border-slate-200/80 shadow-sm hover:border-brand-400 hover:shadow-md transition-all duration-200 text-left"
              >
                <span className="w-10 h-10 rounded-lg bg-brand-50 text-brand-700 flex items-center justify-center flex-shrink-0 group-hover:bg-brand-600 group-hover:text-white transition-colors">
                  <SportBadgeIcon sportName={sport.name} className="w-5 h-5" />
                </span>
                <span className="text-sm font-semibold text-slate-800 group-hover:text-brand-700 transition-colors">
                  {sport.name}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Featured Venues */}
      <section id="venues-near-you" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-16 scroll-mt-20">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Featured Venues</h2>
            <p className="text-sm text-slate-500 mt-1">Explore active turfs and courts ready to book.</p>
          </div>
          <Link
            href="/search"
            className="inline-flex items-center gap-1 text-brand-700 hover:text-brand-800 font-semibold text-sm transition-colors"
          >
            <span>View all</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white border border-slate-200/70 rounded-2xl h-72 animate-pulse" />
            ))}
          </div>
        ) : featuredVenues.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredVenues.map((v) => (
              <VenueCard key={v.venueId} venue={v} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 text-center py-16 px-4 text-slate-400">
            <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
              <BuildingVenueIcon className="w-6 h-6" />
            </div>
            <p className="mt-4 text-lg font-medium text-slate-700">No venues available yet</p>
            <p className="text-sm text-slate-500 mt-1">New sports facilities are being added regularly.</p>
          </div>
        )}
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="bg-white border-y border-slate-200/80 py-14 px-4 scroll-mt-20">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">How Booking Works</h2>
            <p className="text-sm text-slate-500 mt-1.5">From finding a court to stepping onto the pitch.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                Icon: SearchIcon,
                title: 'Search & Filter',
                desc: 'Filter venues by sport, city, play date, amenities, and exact slot pricing.',
              },
              {
                Icon: CalendarIcon,
                title: 'Pick Your Slot',
                desc: 'Check live ground availability and lock in your preferred time window.',
              },
              {
                Icon: ShieldCheckIcon,
                title: 'Confirm & Play',
                desc: 'Pay securely via UPI, card, or netbanking and receive an instant booking receipt.',
              },
            ].map((step) => {
              const StepIcon = step.Icon;
              return (
                <div
                  key={step.title}
                  className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-6 text-left"
                >
                  <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 border border-brand-200/70 flex items-center justify-center mb-4">
                    <StepIcon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-slate-900 text-base mb-1.5">{step.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{step.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Partner CTA Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="rounded-2xl bg-slate-900 p-8 sm:p-10 text-white shadow-lg flex flex-col md:flex-row items-center justify-between gap-6 border border-slate-800">
          <div className="max-w-xl text-center md:text-left">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">Own or manage a sports venue?</h2>
            <p className="text-slate-300 text-sm sm:text-base mt-2">
              Manage grounds, dynamic pricing, walk-in bookings, refunds, and payouts from one partner workspace.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 flex-shrink-0">
            <Link
              href="/register?role=owner"
              className="btn-primary px-6 py-3 rounded-xl text-sm"
            >
              List Your Venue →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
