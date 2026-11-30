'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  searchVenues,
  fetchDiscoverySports,
  fetchDiscoveryCities,
  VenueSummaryDto,
  SportDto,
} from '@/lib/api/discovery';
import VenueCard from '@/components/marketplace/VenueCard';
import FilterSidebar from '@/components/marketplace/FilterSidebar';
import Header from '@/components/ui/Header';
import Footer from '@/components/ui/Footer';

function VenueSkeleton() {
  return (
    <div className="bg-gray-100 rounded-2xl animate-pulse overflow-hidden">
      <div className="h-48 bg-gray-200" />
      <div className="p-4 space-y-2">
        <div className="h-4 bg-gray-200 rounded w-3/4" />
        <div className="h-3 bg-gray-200 rounded w-1/2" />
        <div className="h-3 bg-gray-200 rounded w-1/3" />
      </div>
    </div>
  );
}

export default function SearchPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // ─── Filter state from URL ───
  const [q, setQ] = useState(searchParams.get('q') || '');
  const [city, setCity] = useState(searchParams.get('city') || '');
  const [sport, setSport] = useState(searchParams.get('sport') || '');
  const [maxPricePaise, setMaxPricePaise] = useState(searchParams.get('maxPricePaise') || '');
  const [page, setPage] = useState(parseInt(searchParams.get('page') || '0', 10));

  // ─── Results state ───
  const [venues, setVenues] = useState<VenueSummaryDto[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // ─── Catalog data ───
  const [sports, setSports] = useState<SportDto[]>([]);
  const [cities, setCities] = useState<string[]>([]);

  // Debounce ref
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  // Load catalogs once
  useEffect(() => {
    Promise.allSettled([fetchDiscoverySports(), fetchDiscoveryCities()]).then(([s, c]) => {
      if (s.status === 'fulfilled') setSports(s.value);
      if (c.status === 'fulfilled') setCities(c.value);
    });
  }, []);

  // Sync URL → state on mount
  useEffect(() => {
    setQ(searchParams.get('q') || '');
    setCity(searchParams.get('city') || '');
    setSport(searchParams.get('sport') || '');
    setMaxPricePaise(searchParams.get('maxPricePaise') || '');
    setPage(parseInt(searchParams.get('page') || '0', 10));
  }, [searchParams]);

  // Run search whenever filter state changes
  const doSearch = useCallback(async (overridePage?: number) => {
    setLoading(true);
    setError('');
    const currentPage = overridePage !== undefined ? overridePage : page;
    try {
      const result = await searchVenues({
        q: q || undefined,
        city: city || undefined,
        sport: sport || undefined,
        maxPricePaise: maxPricePaise ? parseInt(maxPricePaise, 10) : undefined,
        page: currentPage,
        size: 12,
      });
      setVenues(result.venues);
      setTotalElements(result.totalElements);
      setTotalPages(result.totalPages);
    } catch (e) {
      setError('Failed to load venues. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [q, city, sport, maxPricePaise, page]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => doSearch(), q ? 300 : 0);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [doSearch]);

  function pushToUrl(newPage = 0) {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (city) params.set('city', city);
    if (sport) params.set('sport', sport);
    if (maxPricePaise) params.set('maxPricePaise', maxPricePaise);
    if (newPage > 0) params.set('page', String(newPage));
    router.push(`/search?${params.toString()}`);
  }

  function handleFilterChange(key: string, value: string) {
    if (key === 'city') setCity(value);
    if (key === 'sport') setSport(value);
    if (key === 'maxPricePaise') setMaxPricePaise(value);
    setPage(0);
  }

  function handleReset() {
    setQ(''); setCity(''); setSport(''); setMaxPricePaise(''); setPage(0);
    router.push('/search');
  }

  function handlePageChange(newPage: number) {
    setPage(newPage);
    pushToUrl(newPage);
  }

  const sportNames = sports.map(s => s.name);

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1 max-w-7xl mx-auto px-4 py-8 w-full">
        {/* Search input bar */}
        <div className="mb-6 flex gap-3">
          <input
            type="text"
            placeholder="Search venues, sports, locations..."
            value={q}
            onChange={e => { setQ(e.target.value); setPage(0); }}
            className="flex-1 px-4 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-brand-500 text-sm"
          />
        </div>

        <div className="flex gap-6">
          {/* Sidebar */}
          <FilterSidebar
            city={city}
            sport={sport}
            maxPricePaise={maxPricePaise}
            cities={cities}
            sports={sportNames}
            onCityChange={v => handleFilterChange('city', v)}
            onSportChange={v => handleFilterChange('sport', v)}
            onMaxPriceChange={v => handleFilterChange('maxPricePaise', v)}
            onReset={handleReset}
          />

          {/* Results */}
          <div className="flex-1 min-w-0">
            {/* Results count */}
            {!loading && (
              <p className="text-sm text-gray-500 mb-4">
                {totalElements === 0
                  ? 'No venues found'
                  : `${totalElements} venue${totalElements !== 1 ? 's' : ''} found`}
              </p>
            )}

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 mb-4 text-sm">
                {error}
              </div>
            )}

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...Array(6)].map((_, i) => <VenueSkeleton key={i} />)}
              </div>
            ) : venues.length === 0 ? (
              <div className="text-center py-20">
                <span className="text-5xl">🔍</span>
                <p className="mt-4 font-medium text-gray-500">No venues match your filters</p>
                <p className="text-sm text-gray-400 mt-1">Try broadening your search or clearing filters</p>
                <button
                  onClick={handleReset}
                  className="mt-4 btn-secondary text-sm px-6 py-2"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {venues.map(v => <VenueCard key={v.venueId} venue={v} />)}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex justify-center gap-2 mt-8">
                    <button
                      disabled={page === 0}
                      onClick={() => handlePageChange(page - 1)}
                      className="px-4 py-2 rounded-lg border border-gray-200 text-sm disabled:opacity-40 hover:bg-gray-50"
                    >
                      ← Previous
                    </button>
                    <span className="px-4 py-2 text-sm text-gray-600">
                      Page {page + 1} of {totalPages}
                    </span>
                    <button
                      disabled={page >= totalPages - 1}
                      onClick={() => handlePageChange(page + 1)}
                      className="px-4 py-2 rounded-lg border border-gray-200 text-sm disabled:opacity-40 hover:bg-gray-50"
                    >
                      Next →
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
