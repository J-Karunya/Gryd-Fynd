# GrydFynd — Development Log

## 2026-11-30 — Milestone 6: Customer Marketplace, Discovery Engine & Quality Gate

### Status: ✅ Complete

---

### Key Accomplishments & Deliverables

1. **Database Schema & Migration (`V6__marketplace_discovery.sql`):**
   - Enabled `postgis` and `pg_trgm` extensions on PostgreSQL 16.
   - Added `is_published BOOLEAN NOT NULL DEFAULT FALSE`, `location GEOGRAPHY(POINT, 4326)`, GIST spatial index `idx_venues_location`, and `pg_trgm` GIN indexes (`idx_venues_name_trgm`, `idx_venues_city_trgm`).
   - Created `venue_images` table with unique cover image constraint `uq_venue_cover_image`.
   - Verified `V6` applied cleanly to both `grydfynd` (dev) and `grydfynd_test` (test) without modifying `V1`–`V5`.

2. **Backend Discovery Module (`com.grydfynd.discovery`):**
   - Resolved text-block compilation issue and PostgreSQL typed null parameter binding in `VenueDiscoveryRepository`.
   - Public endpoints (`permitAll` GET in `SecurityConfig`):
     - `GET /api/v1/discovery/sports`, `/amenities`, `/cities`, `/venues`, `/venues/{venueId}`, `/venues/{venueId}/grounds`.
   - Filters: text search (`ILIKE` + `pg_trgm` similarity), `city`, `sport`, `minPricePaise`/`maxPricePaise`, `amenityIds` (**AND** semantics: venue must match all selected amenities), PostGIS `ST_DWithin`/`ST_Distance` radius & `DISTANCE_ASC` sorting, and deterministic pagination.
   - **Availability-aware discovery (Mode B):** `date` + `startTime` + `endTime` uses set-based batch queries (`OperatingHoursRepository.findAllByVenueIdIn`, `PricingRuleRepository.findAllActiveByGroundIdIn`, `InventoryReservationRepository.findBlockingReservationsForGrounds`) and `PricingCalculationService` (zero N+1 queries) before pagination.
   - **Geospatial synchronization:** `VenueService.createVenue` and `updateVenue` validate lat/lng pairs and invoke `VenueRepository.syncLocation` (`ST_MakePoint(lng, lat)` SRID 4326).

3. **Frontend Marketplace (`Next.js 14 App Router`):**
   - Homepage (`/`), `/search` (URL-state filters, GPS nearby, availability window, amenities, price, sort, pagination, skeletons, empty/error states), `/venues/[venueId]` (ground selector, `DateSelector`, `AvailabilityGrid`, `409` conflict refresh + `returnUrl` post-login redirect).
   - `npx tsc --noEmit` (0 errors) and `npm run build` (22 routes) succeeded.

4. **Automated Testing Infrastructure (`grydfynd_test`):**
   - Configured isolated PostgreSQL 16 + PostGIS test profile (`src/test/resources/application-test.yml`).
   - Added JUnit 5 + MockMvc + real PostgreSQL integration suites: `GrydFyndApplicationTests`, `AuthAndTenantIntegrationTest`, `InventoryAndBookingIntegrationTest` (including 10-thread concurrency & GiST exclusion across all 4 blocking states), `DiscoveryIntegrationTest`.
   - All 8/8 tests passed (`mvn test`: 0 failures, 0 errors, 0 skipped).

---

## 2026-11-30 — Phase 5: Booking Engine, Reservation Lifecycle & Concurrency Control

### Status: ✅ Complete

---

### Key Accomplishments & Deliverables

1. **Database Schema & Migrations (`V5__booking_details_idempotency_audit.sql`):**
   - `booking_details`: Business metadata 1:1 with `inventory_reservations` (booking reference `GF-XXXXXXXX`, booking source, currency, `price_snapshot_paise`, `confirmed_at`, `cancelled_at`, `cancellation_reason`).
   - `idempotency_records`: Persistent idempotency keyed on `(user_id, operation, idempotency_key)` with SHA-256 `request_fingerprint` and TTL.
   - `reservation_audit_events`: Immutable audit trail of every reservation state transition.
   - Partial index `idx_inv_res_held_expires` on `inventory_reservations(expires_at)` for fast expiry sweeps and `idx_inv_res_created_by` for customer lookups.

2. **Backend Booking Module (`com.grydfynd.booking`):**
   - Entities & Enums: `BookingDetails`, `IdempotencyRecord`, `ReservationAuditEvent`, `BookingSource`, `ActorType`.
   - Repositories: `BookingDetailsRepository`, `IdempotencyRecordRepository`, `ReservationAuditEventRepository`, plus `findExpiredHolds` added to `InventoryReservationRepository`.
   - Services:
     - `BookingHoldService`: Validates active venue/ground, slot duration, lazy-expires stale holds, computes server-authoritative price via `PricingCalculationService`, inserts `HELD` reservation guarded by PostgreSQL GiST exclusion (`DataIntegrityViolationException` → `SlotUnavailableException` 409), persists `BookingDetails`, audit event, and idempotency record.
     - `IdempotencyService`: SHA-256 request fingerprinting, replay of identical requests, `422 Unprocessable Entity` on key reuse with different payload.
     - `BookingConfirmationService`: Dev-only confirmation (`grydfynd.booking.dev-confirmation-enabled`), lazy expiry check, `HELD → CONFIRMED` transition.
     - `BookingCancellationService`: `HELD/CONFIRMED → CANCELLED` transition releasing the GiST slot immediately.
     - `ReservationExpiryService` + `ReservationExpiryScheduler`: Scheduled sweep (`@EnableScheduling`, 15s default) transitioning expired `HELD` rows to `EXPIRED`.
     - `BookingService`: Paginated history and booking detail queries with ownership checks.
   - Controller: `BookingController` (`POST /api/v1/bookings/holds`, `POST /api/v1/bookings/{id}/confirm`, `POST /api/v1/bookings/{id}/cancel`, `GET /api/v1/bookings/me`, `GET /api/v1/bookings/{id}`).
   - Exception handling: `SlotUnavailableException` (409), `InvalidBookingStateException` (409), `IdempotencyConflictException` (422) in `GlobalExceptionHandler`.
   - CORS updated in `SecurityConfig` to allow `Idempotency-Key` header.

3. **Frontend Next.js 14 Integration:**
   - Types (`src/types/booking.ts`) and API client (`src/lib/api/bookings.ts`).
   - Components: `BookingStatusBadge`, `HoldCountdown` (server-clock skew compensated), `BookingSummary`, `CancellationDialog`.
   - Pages: `/checkout/[bookingId]`, `/bookings`, `/bookings/[bookingId]`.
   - Extended `SlotCard` and `AvailabilityGrid` on `/venues/[venueId]/availability` so `AVAILABLE` slots trigger hold creation and redirect to checkout.

---

## 2026-11-29 — Phase 4: Inventory & Availability Engine

### Status: ✅ Complete

---

### Key Accomplishments & Deliverables

1. **Database Schema & Migrations (`V4__inventory_reservations_and_slot_config.sql`):**
   - Configurable `slot_duration_minutes` added to `grounds` (default 60, constraint 1–480).
   - Created authoritative `inventory_reservations` table (UUID PK, tenant FK, ground FK, start_time, end_time, reservation_type, reservation_status, expires_at, created_by FK, notes, timestamps).
   - Performance indexes on `(ground_id, start_time, end_time)`, `(ground_id, reservation_status)`, `(tenant_id)`, and partial index on `expires_at`.
   - PostgreSQL GiST exclusion constraint `excl_no_overlapping_reservations` using `btree_gist`:
     - Restricts: `(ground_id WITH =, tstzrange(start_time, end_time, '[)') WITH &&)`
     - Partial index predicate: `WHERE (reservation_status IN ('HELD', 'PAYMENT_PENDING', 'CONFIRMED', 'MAINTENANCE'))`
     - Non-blocking statuses (`CANCELLED`, `EXPIRED`) do not conflict.
     - Half-open interval `[)` guarantees back-to-back adjacent bookings succeed without false conflicts.

2. **Backend Domain & Services (`com.grydfynd.inventory`):**
   - Enums: `ReservationType` (`BOOKING_HOLD`, `BOOKING_CONFIRMED`, `MAINTENANCE`, `ADMIN_CLOSURE`), `ReservationStatus` (`HELD`, `PAYMENT_PENDING`, `CONFIRMED`, `MAINTENANCE`, `CANCELLED`, `EXPIRED`), `SlotStatus` (`AVAILABLE`, `UNAVAILABLE`, `CLOSED`, `UNPRICED`, `PAST`).
   - Entity: `InventoryReservation`.
   - Repository: `InventoryReservationRepository` with query `findBlockingReservations` using half-open time interval logic.
   - `PricingCalculationService`: Deterministic highest-priority pricing rule selection covering slot start time; day-specific rules preferred over wildcard rules.
   - `SlotGenerationService`: Timezone-aware slot generation across venue/ground operating hours, past-time cutoff using `Instant.now()`, blocking reservation overlap checks in a single query, and pricing assignment.
   - `AvailabilityService`: Daily and date-range queries (max 7 days validation).
   - `AvailabilityController`:
     - `GET /api/v1/grounds/{groundId}/availability?date=YYYY-MM-DD`
     - `GET /api/v1/grounds/{groundId}/availability/range?from=YYYY-MM-DD&to=YYYY-MM-DD`
   - Security: Permitted public GET requests in `SecurityConfig` for active grounds.

3. **Frontend Next.js 14 Integration:**
   - Types: `frontend/src/types/availability.ts`.
   - API client: `frontend/src/lib/api/availability.ts`.
   - Reusable components:
     - `SlotCard`: Dynamic status styling (Available, Booked, Closed, No Price, Past) and Rupee price display with timezone formatting.
     - `AvailabilityGrid`: Displays daily slots with summary count.
     - `AvailabilityLegend`: Color-coded legend.
     - `DateSelector`: Day navigation with past-date prevention.
   - Pages:
     - `/owner/venues/[venueId]/availability`: Owner preview page with ground switcher, date selector, and live slot breakdown.
     - `/venues/[venueId]/availability`: Public customer-facing availability view.
     - Added "📅 View Availability" shortcut directly from venue management page.

4. **Verification Matrix:**
   - [PASS] Daily availability endpoint calculates correct slot count based on venue operating hours.
   - [PASS] Pricing rule precedence: Peak night rule (priority 10, ₹1500) overrides regular daytime rule (priority 0, ₹1000).
   - [PASS] Unpriced slots: Windows without active pricing rules correctly marked `UNPRICED`.
   - [PASS] Date range availability (3-day query).
   - [PASS] PostgreSQL GiST exclusion constraint blocks overlapping reservation attempts with exclusion constraint violation error.
   - [PASS] Adjacent back-to-back reservations succeed.
   - [PASS] Reserved slot immediately reflected as `UNAVAILABLE` in availability endpoint.
   - [PASS] Frontend Next.js production build (`npm run build`) succeeded across all 15 routes.

---

## 2026-11-22 — Phase 3: Venue, Ground, Operating Hours & Pricing Management

### Status: ✅ Complete

---

### Key Accomplishments & Deliverables

1. **Database Schema & Migrations (`V3__venues_grounds_operating_hours_pricing.sql`):**
   - Implemented Flyway migration V3 creating 7 relational tables:
     - `sports` (seeded 10 sports: Football, Cricket, Badminton, Basketball, Tennis, Volleyball, Swimming, Pickleball, Table Tennis, Squash).
     - `amenities` (seeded 12 amenities: Parking, Floodlights, Changing Rooms, Washrooms, Drinking Water, Equipment Rental, First Aid, Showers, Seating Area, Cafeteria, Wi-Fi, Lockers).
     - `venues` (UUID PK, tenant FK, name, slug, description, address lines 1 & 2, city, state, postal code, lat/lng, contact phone/email, timezone, venue_status, timestamps).
     - `venue_amenities` (many-to-many join between venues and amenities).
     - `grounds` (UUID PK, venue FK, tenant FK, sport FK, name, description, ground_type, surface_type, capacity, ground_status, timestamps).
     - `operating_hours` (UUID PK, venue FK, ground FK nullable, day_of_week 1..7, open_time, close_time, is_closed, timestamps).
     - `pricing_rules` (UUID PK, ground FK, sport FK nullable, rule_name, rule_type, day_of_week nullable, start_time, end_time, price_paise > 0, priority, is_active, timestamps).

2. **Backend Domain & Services (`com.grydfynd.venue`):**
   - Enums: `VenueStatus`, `GroundStatus`, `GroundType`, `PricingRuleType`.
   - Entities: `Sport`, `Amenity`, `Venue`, `Ground`, `OperatingHours`, `PricingRule`.
   - Repositories: `SportRepository`, `AmenityRepository`, `VenueRepository`, `GroundRepository`, `OperatingHoursRepository`, `PricingRuleRepository`.
   - Services:
     - `CatalogService`: Retrieves active sports and amenities.
     - `VenueService`: Slug generation, tenant-scoped venue creation, listing, detail lookup, update, and status management.
     - `GroundService`: Ground creation, unique name validation per venue, capacity checks, and status management.
     - `OperatingHoursService`: Validates interval boundaries (`openTime < closeTime`) and prevents overlapping operating windows within the same day.
     - `PricingRuleService`: Integer paise enforcement (`pricePaise > 0`), interval validation (`startTime < endTime`), priority-based conflict detection (rejects ambiguous overlapping rules with identical priority), and deactivation.
   - Controllers:
     - `CatalogController`: `/api/v1/sports`, `/api/v1/amenities`.
     - `VenueController`: `/api/v1/tenants/{tenantId}/venues`, `/api/v1/venues/{venueId}`, `/api/v1/venues/{venueId}/status`, `/api/v1/venues/{venueId}/operating-hours`.
     - `GroundController`: `/api/v1/venues/{venueId}/grounds`, `/api/v1/grounds/{groundId}`, `/api/v1/grounds/{groundId}/status`, `/api/v1/grounds/{groundId}/pricing-rules`, `/api/v1/pricing-rules/{ruleId}`.

3. **Frontend Architecture & Next.js 14 Integration:**
   - Types: `frontend/src/types/venue.ts`.
   - API client modules: `src/lib/api/catalog.ts`, `src/lib/api/venues.ts`, `src/lib/api/grounds.ts`.
   - Pages:
     - `/owner/venues`: Facility switcher, venue cards showing address, status badges, grounds count, and "+ Add New Venue" CTA.
     - `/owner/venues/new`: Create venue form with real-time amenity checkboxes.
     - `/owner/venues/[venueId]`: Venue details overview, amenities pills, grounds table with status badges and "Add Ground" CTA, and interactive weekly operating hours schedule editor.
     - `/owner/venues/[venueId]/edit`: Full edit form for venue attributes.
     - `/owner/venues/[venueId]/grounds/new`: Ground creation form with dynamic sport selection.
     - `/owner/grounds/[groundId]`: Ground details, operational status switcher (`ACTIVE`, `MAINTENANCE`, `INACTIVE`), active pricing rules table (showing rupee values and integer paise), and add pricing rule form with INR to paise conversion.

4. **Verification Matrix:**
   - Live Backend Integration Suite (`verify_phase3_backend_clean.ps1`):
     - [PASS] Public sports catalog query (10 sports returned)
     - [PASS] Public amenities catalog query (12 amenities returned)
     - [PASS] Tenant creation & owner registration
     - [PASS] Venue creation with amenities & slug generation
     - [PASS] Venue listing & detail query
     - [PASS] Venue description & status patch
     - [PASS] Weekly operating hours batch configuration & validation
     - [PASS] Ground creation under venue with sport and capacity
     - [PASS] Ground listing & capacity patch
     - [PASS] Pricing rules creation in integer paise & rupee conversion
     - [PASS] Overlapping ambiguous rule rejection (400 Bad Request)
     - [PASS] Negative price rejection (400 Bad Request)
     - [PASS] Cross-tenant venue listing blocked (403 Forbidden)
     - [PASS] Cross-tenant ground creation blocked (403 Forbidden)
     - [PASS] Pricing rule deactivation
   - Next.js 14 Build Verification:
     - 0 TypeScript errors, 0 ESLint errors.
     - All 13 routes compiled and statically/dynamically generated.
     - All routes verified live with 200 OK.
