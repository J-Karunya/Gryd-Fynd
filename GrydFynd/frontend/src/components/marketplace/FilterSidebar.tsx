'use client';

import React from 'react';

interface FilterSidebarProps {
  city: string;
  sport: string;
  maxPricePaise: string;
  cities: string[];
  sports: string[];
  onCityChange: (v: string) => void;
  onSportChange: (v: string) => void;
  onMaxPriceChange: (v: string) => void;
  onReset: () => void;
}

const PRICE_OPTIONS = [
  { label: 'Any price', value: '' },
  { label: 'Under ₹500/hr', value: '50000' },
  { label: 'Under ₹1,000/hr', value: '100000' },
  { label: 'Under ₹1,500/hr', value: '150000' },
  { label: 'Under ₹2,000/hr', value: '200000' },
];

export default function FilterSidebar({
  city, sport, maxPricePaise, cities, sports,
  onCityChange, onSportChange, onMaxPriceChange, onReset,
}: FilterSidebarProps) {
  return (
    <aside className="w-64 flex-shrink-0">
      <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-5 sticky top-20">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-gray-900 text-sm">Filters</h3>
          <button
            onClick={onReset}
            className="text-xs text-brand-600 hover:text-brand-700 font-medium"
          >
            Reset all
          </button>
        </div>

        {/* City */}
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1.5">City</label>
          <select
            value={city}
            onChange={e => onCityChange(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500 text-sm bg-white"
          >
            <option value="">All Cities</option>
            {cities.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {/* Sport */}
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1.5">Sport</label>
          <div className="space-y-1.5">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="sport"
                value=""
                checked={sport === ''}
                onChange={() => onSportChange('')}
                className="text-brand-600"
              />
              <span className="text-sm text-gray-700">All Sports</span>
            </label>
            {sports.map(s => (
              <label key={s} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="sport"
                  value={s}
                  checked={sport === s}
                  onChange={() => onSportChange(s)}
                  className="text-brand-600"
                />
                <span className="text-sm text-gray-700">{s}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Price */}
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1.5">Max Price</label>
          <select
            value={maxPricePaise}
            onChange={e => onMaxPriceChange(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500 text-sm bg-white"
          >
            {PRICE_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
      </div>
    </aside>
  );
}
