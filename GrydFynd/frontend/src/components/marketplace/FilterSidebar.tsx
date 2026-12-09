'use client';

import React, { useState } from 'react';
import { AmenityDto } from '@/lib/api/discovery';
import { MapPinIcon } from '@/components/ui/Icons';

interface FilterSidebarProps {
  city: string;
  sport: string;
  minPriceRupees: string;
  maxPriceRupees: string;
  selectedAmenityIds: string[];
  date: string;
  hasLocation: boolean;
  radiusKm: string;
  locationError: string;
  cities: string[];
  sports: string[];
  amenities: AmenityDto[];
  onCityChange: (v: string) => void;
  onSportChange: (v: string) => void;
  onPriceRangeChange: (minRupees: string, maxRupees: string) => void;
  onToggleAmenity: (id: string) => void;
  onDateChange: (v: string) => void;
  onRequestLocation: () => void;
  onClearLocation: () => void;
  onRadiusChange: (v: string) => void;
  onReset: () => void;
}

function getLocalDateStr(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function FilterSidebar({
  city,
  sport,
  minPriceRupees,
  maxPriceRupees,
  selectedAmenityIds,
  date,
  hasLocation,
  radiusKm,
  locationError,
  cities,
  sports,
  amenities,
  onCityChange,
  onSportChange,
  onPriceRangeChange,
  onToggleAmenity,
  onDateChange,
  onRequestLocation,
  onClearLocation,
  onRadiusChange,
  onReset,
}: FilterSidebarProps) {
  const isExactInitial = Boolean(
    minPriceRupees && maxPriceRupees && minPriceRupees === maxPriceRupees
  );
  const [priceMode, setPriceMode] = useState<'range' | 'exact'>(
    isExactInitial ? 'exact' : 'range'
  );

  const todayStr = getLocalDateStr(0);
  const tomorrowStr = getLocalDateStr(1);

  const sanitizeDigits = (val: string) => val.replace(/\D/g, '').slice(0, 5);

  return (
    <aside className="w-full md:w-72 flex-shrink-0">
      <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-5 md:sticky md:top-20">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-gray-900 text-sm">Filters</h3>
          <button
            type="button"
            onClick={onReset}
            className="text-xs text-brand-600 hover:text-brand-700 font-medium"
          >
            Reset all
          </button>
        </div>

        {/* Location / Proximity */}
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1.5">Nearby (GPS)</label>
          {hasLocation ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between bg-brand-50 border border-brand-200 rounded-lg px-2.5 py-1.5 text-xs text-brand-700">
                <span className="inline-flex items-center gap-1.5">
                  <MapPinIcon className="w-3.5 h-3.5" />
                  Location active
                </span>
                <button
                  type="button"
                  onClick={onClearLocation}
                  className="font-semibold hover:underline"
                >
                  Clear
                </button>
              </div>
              <select
                value={radiusKm}
                onChange={(e) => onRadiusChange(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500 text-xs bg-white"
              >
                <option value="">Any distance (Nearest first)</option>
                <option value="10">Within 10 km</option>
                <option value="25">Within 25 km</option>
                <option value="50">Within 50 km</option>
                <option value="100">Within 100 km</option>
              </select>
            </div>
          ) : (
            <button
              type="button"
              onClick={onRequestLocation}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50 flex items-center justify-center gap-1.5"
            >
              <MapPinIcon className="w-3.5 h-3.5 text-slate-500" />
              Use my current location
            </button>
          )}
          {locationError && (
            <p className="text-[11px] text-red-600 mt-1">{locationError}</p>
          )}
        </div>

        {/* Play Date (no forced start/end timings) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-medium text-gray-600">Play Date</label>
            {date && (
              <button
                type="button"
                onClick={() => onDateChange('')}
                className="text-[11px] text-gray-500 hover:text-gray-700 underline"
              >
                Clear
              </button>
            )}
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => onDateChange('')}
              className={`py-1.5 rounded-lg text-[11px] font-medium border ${
                date === ''
                  ? 'bg-brand-600 text-white border-brand-600'
                  : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
              }`}
            >
              Any
            </button>
            <button
              type="button"
              onClick={() => onDateChange(todayStr)}
              className={`py-1.5 rounded-lg text-[11px] font-medium border ${
                date === todayStr
                  ? 'bg-brand-600 text-white border-brand-600'
                  : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
              }`}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => onDateChange(tomorrowStr)}
              className={`py-1.5 rounded-lg text-[11px] font-medium border ${
                date === tomorrowStr
                  ? 'bg-brand-600 text-white border-brand-600'
                  : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
              }`}
            >
              Tomorrow
            </button>
          </div>
          <input
            type="date"
            min={todayStr}
            value={date}
            onChange={(e) => onDateChange(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500 text-xs bg-white"
          />
        </div>

        {/* City */}
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1.5">City</label>
          <select
            value={city}
            onChange={(e) => onCityChange(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500 text-sm bg-white"
          >
            <option value="">All Cities</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {/* Sport */}
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1.5">Sport</label>
          <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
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
            {sports.map((s) => (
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

        {/* Slot Price (Exact or Range) */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-medium text-gray-600">Slot Price (₹)</label>
            {(minPriceRupees || maxPriceRupees) && (
              <button
                type="button"
                onClick={() => onPriceRangeChange('', '')}
                className="text-[11px] text-gray-500 hover:text-gray-700 underline"
              >
                Clear
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-gray-100 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => {
                setPriceMode('range');
              }}
              className={`py-1 rounded-md transition ${
                priceMode === 'range'
                  ? 'bg-white text-gray-900 shadow-xs'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Price Range
            </button>
            <button
              type="button"
              onClick={() => {
                setPriceMode('exact');
                const val = minPriceRupees || maxPriceRupees;
                if (val) onPriceRangeChange(val, val);
              }}
              className={`py-1 rounded-md transition ${
                priceMode === 'exact'
                  ? 'bg-white text-gray-900 shadow-xs'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Exact Price
            </button>
          </div>

          {priceMode === 'exact' ? (
            <div>
              <div className="flex rounded-lg border border-gray-200 overflow-hidden focus-within:ring-2 focus-within:ring-brand-500">
                <span className="px-2.5 py-2 bg-gray-50 text-xs text-gray-500 border-r border-gray-200">
                  ₹
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="e.g. 500"
                  value={minPriceRupees}
                  onChange={(e) => {
                    const clean = sanitizeDigits(e.target.value);
                    onPriceRangeChange(clean, clean);
                  }}
                  className="w-full px-2.5 py-1.5 text-xs focus:outline-none"
                />
              </div>
              <p className="text-[11px] text-gray-400 mt-1">
                Matches venues with slots at this exact rate and shows their timings.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div className="flex rounded-lg border border-gray-200 overflow-hidden focus-within:ring-2 focus-within:ring-brand-500">
                  <span className="px-2 py-1.5 bg-gray-50 text-[11px] text-gray-500 border-r border-gray-200">
                    Min
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="₹0"
                    value={minPriceRupees}
                    onChange={(e) =>
                      onPriceRangeChange(sanitizeDigits(e.target.value), maxPriceRupees)
                    }
                    className="w-full px-2 py-1.5 text-xs focus:outline-none"
                  />
                </div>
                <div className="flex rounded-lg border border-gray-200 overflow-hidden focus-within:ring-2 focus-within:ring-brand-500">
                  <span className="px-2 py-1.5 bg-gray-50 text-[11px] text-gray-500 border-r border-gray-200">
                    Max
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="Any"
                    value={maxPriceRupees}
                    onChange={(e) =>
                      onPriceRangeChange(minPriceRupees, sanitizeDigits(e.target.value))
                    }
                    className="w-full px-2 py-1.5 text-xs focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: '≤ ₹500', min: '', max: '500' },
                  { label: '≤ ₹1,000', min: '', max: '1000' },
                  { label: '≤ ₹1,500', min: '', max: '1500' },
                ].map((preset) => {
                  const active = minPriceRupees === preset.min && maxPriceRupees === preset.max;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => onPriceRangeChange(preset.min, preset.max)}
                      className={`px-2 py-1 rounded-md text-[11px] font-medium border ${
                        active
                          ? 'bg-brand-50 text-brand-700 border-brand-300'
                          : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Amenities */}
        {amenities.length > 0 && (
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1.5">
              Amenities <span className="text-[10px] text-gray-400">(matches all selected)</span>
            </label>
            <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
              {amenities.map((am) => (
                <label key={am.id} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedAmenityIds.includes(am.id)}
                    onChange={() => onToggleAmenity(am.id)}
                    className="rounded text-brand-600"
                  />
                  <span className="text-sm text-gray-700">{am.name}</span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
