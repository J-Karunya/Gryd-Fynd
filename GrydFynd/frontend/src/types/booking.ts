// ── Booking types ─────────────────────────────────────────────────────────────

export type BookingStatus =
  | 'HELD'
  | 'PAYMENT_PENDING'
  | 'CONFIRMED'
  | 'CANCELLED'
  | 'EXPIRED';

export type BookingSource =
  | 'CUSTOMER_APP'
  | 'STAFF_POS'
  | 'PHONE'
  | 'WALK_IN';

export interface BookingResponse {
  bookingId: string;
  bookingReference: string;
  reservationId: string;
  bookingStatus: BookingStatus;
  groundId: string;
  groundName: string;
  venueId: string;
  venueName: string;
  venueTimezone: string;
  startTime: string;      // ISO-8601 UTC
  endTime: string;        // ISO-8601 UTC
  priceSnapshotPaise: number;
  priceDisplay: string;
  currency: string;
  bookingSource: BookingSource;
  expiresAt: string | null;
  confirmedAt: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  cancellable: boolean;
  createdAt: string;
  serverTime: string;
}

export interface BookingListResponse {
  bookings: BookingResponse[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface CreateHoldRequest {
  groundId: string;
  startTime: string;   // ISO-8601 UTC
  endTime: string;     // ISO-8601 UTC
}
