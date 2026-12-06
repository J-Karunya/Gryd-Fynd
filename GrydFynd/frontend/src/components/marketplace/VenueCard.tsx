'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { VenueSummaryDto } from '@/lib/api/discovery';

interface VenueCardProps {
  venue: VenueSummaryDto;
}

function formatDistance(meters: number | null): string {
  if (meters === null || meters === undefined) return '';
  if (meters < 1000) return `${Math.round(meters)} m away`;
  return `${(meters / 1000).toFixed(1)} km away`;
}

export default function VenueCard({ venue }: VenueCardProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [venue.coverImageUrl]);

  return (
    <Link
      href={`/venues/${venue.venueId}`}
      className="group block bg-white rounded-2xl border border-gray-200 hover:border-brand-300 hover:shadow-lg transition-all duration-200 overflow-hidden"
    >
      {/* Cover Image */}
      <div className="relative h-48 bg-gradient-to-br from-brand-100 to-brand-200 overflow-hidden">
        {venue.coverImageUrl && !imgError ? (
          <img
            src={venue.coverImageUrl}
            alt={venue.venueName}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="text-5xl">🏟️</span>
          </div>
        )}
        {/* Sport badges */}
        <div className="absolute bottom-2 left-2 flex flex-wrap gap-1">
          {venue.supportedSports.slice(0, 3).map(sport => (
            <span
              key={sport}
              className="bg-white/90 backdrop-blur-sm text-xs font-medium text-gray-700 px-2 py-0.5 rounded-full"
            >
              {sport}
            </span>
          ))}
          {venue.supportedSports.length > 3 && (
            <span className="bg-white/90 backdrop-blur-sm text-xs font-medium text-gray-500 px-2 py-0.5 rounded-full">
              +{venue.supportedSports.length - 3}
            </span>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-gray-900 text-sm leading-tight group-hover:text-brand-600 transition-colors line-clamp-2">
            {venue.venueName}
          </h3>
          {venue.startingPriceDisplay && (
            <div className="text-right flex-shrink-0">
              <div className="text-xs text-gray-500">from</div>
              <div className="font-bold text-brand-600 text-sm">{venue.startingPriceDisplay}</div>
            </div>
          )}
        </div>

        <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
          <span>📍</span>
          <span>{venue.city}, {venue.state}</span>
          {venue.distanceMeters !== null && venue.distanceMeters !== undefined && (
            <span className="text-brand-600 font-medium">· {formatDistance(venue.distanceMeters)}</span>
          )}
        </p>

        {venue.eligibleGroundCount > 0 && (
          <p className="text-xs text-gray-400 mt-2">
            {venue.eligibleGroundCount} ground{venue.eligibleGroundCount !== 1 ? 's' : ''} available
          </p>
        )}

        {venue.amenities && venue.amenities.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {venue.amenities.slice(0, 4).map(am => (
              <span key={am} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                {am}
              </span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
