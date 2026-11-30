'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  fetchDiscoverySports,
  fetchDiscoveryCities,
  searchVenues,
  SportDto,
  VenueSummaryDto,
  DiscoveryPageResponse,
} from '@/lib/api/discovery';
import VenueCard from './VenueCard';

const SPORT_ICONS: Record<string, string> = {
  football: '⚽',
  cricket: '🏏',
  badminton: '🏸',
  basketball: '🏀',
  tennis: '🎾',
  volleyball: '🏐',
  swimming: '🏊',
  pickleball: '🏓',
  'table tennis': '🏓',
  squash: '🎱',
};

function getSportIcon(sportName: string): string {
  return SPORT_ICONS[sportName.toLowerCase()] || '🏅';
}

export default function MarketplaceHomepage() {
  const router = useRouter();
  const [sports, setSports] = useState<SportDto[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [featuredVenues, setFeaturedVenues] = useState<VenueSummaryDto[]>([]);
  const [loading, setLoading] = useState(true);

  // Search bar state
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [sport, setSport] = useState('');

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
    if (sport) params.set('sport', sport);
    router.push(`/search?${params.toString()}`);
  }

  function handleSportClick(sportName: string) {
    router.push(`/search?sport=${encodeURIComponent(sportName)}`);
  }

  return (
    <div>
      {/* ─── Hero ─── */}
      <section className="bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900 text-white py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-extrabold mb-4 leading-tight">
            Book Sports Venues,<br />Instantly
          </h1>
          <p className="text-brand-100 text-lg mb-10">
            Find and book football turfs, cricket nets, badminton courts and more near you.
          </p>

          {/* Search Bar */}
          <div className="bg-white rounded-2xl p-4 flex flex-col sm:flex-row gap-3 shadow-2xl max-w-3xl mx-auto">
            <input
              type="text"
              placeholder="Search venues or sports..."
              value={q}
              onChange={e => setQ(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500 text-sm text-gray-900"
            />
            <select
              value={city}
              onChange={e => setCity(e.target.value)}
              className="px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500 text-sm text-gray-900 bg-white min-w-[130px]"
            >
              <option value="">All Cities</option>
              {cities.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <button
              onClick={handleSearch}
              className="bg-brand-600 hover:bg-brand-700 text-white font-semibold px-8 py-2.5 rounded-xl transition-colors text-sm"
            >
              Search
            </button>
          </div>
        </div>
      </section>

      {/* ─── Browse by Sport ─── */}
      {sports.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 py-14">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Browse by Sport</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {sports.map(sport => (
              <button
                key={sport.id}
                onClick={() => handleSportClick(sport.name)}
                className="flex flex-col items-center gap-2 p-4 bg-white rounded-2xl border border-gray-200 hover:border-brand-300 hover:shadow-md transition-all group"
              >
                <span className="text-3xl">{getSportIcon(sport.name)}</span>
                <span className="text-sm font-medium text-gray-700 group-hover:text-brand-600">{sport.name}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* ─── Featured Venues ─── */}
      <section className="max-w-7xl mx-auto px-4 pb-16">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Venues Near You</h2>
          <Link href="/search" className="text-brand-600 hover:text-brand-700 font-medium text-sm">
            View all →
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-gray-100 rounded-2xl h-72 animate-pulse" />
            ))}
          </div>
        ) : featuredVenues.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredVenues.map(v => (
              <VenueCard key={v.venueId} venue={v} />
            ))}
          </div>
        ) : (
          <div className="text-center py-16 text-gray-400">
            <span className="text-5xl">🏟️</span>
            <p className="mt-4 text-lg font-medium text-gray-500">No venues available yet</p>
            <p className="text-sm text-gray-400 mt-1">Check back soon as more venues join GrydFynd!</p>
          </div>
        )}
      </section>

      {/* ─── How It Works ─── */}
      <section className="bg-gray-50 py-16 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-10">How It Works</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: '🔍', title: 'Search', desc: 'Find sports facilities near you by sport, city or name.' },
              { icon: '📅', title: 'Book a Slot', desc: 'Pick an available time slot and reserve it instantly.' },
              { icon: '🏃', title: 'Play!', desc: 'Show up and enjoy your game — no paperwork needed.' },
            ].map(step => (
              <div key={step.title} className="flex flex-col items-center gap-3">
                <span className="text-4xl">{step.icon}</span>
                <h3 className="font-semibold text-gray-900">{step.title}</h3>
                <p className="text-sm text-gray-500">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
