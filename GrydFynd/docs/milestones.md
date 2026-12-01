# GrydFynd — Development Milestones

| # | Phase | Status | Target |
|---|-------|--------|--------|
| 1 | Project Foundation & Infrastructure | ✅ **Complete** | Spring Boot + Next.js + PostgreSQL + Flyway running |
| 2 | Authentication, RBAC & Multi-Tenant Foundation | ✅ **Complete** | Spring Security, JWT, Refresh Token Rotation, Multi-Tenancy, 9 Roles |
| 3 | Venue, Ground, Operating Hours & Pricing Management | ✅ **Complete** | Sports/Amenities catalog, Venues, Grounds, Operating Hours, Integer-Paise Pricing Rules |
| 4 | Inventory & Availability Engine | ✅ **Complete** | Database-backed availability engine, GiST exclusion constraint, slot generation, pricing precedence |
| 5 | Booking Engine & Concurrency | ✅ **Complete** | Hold → Confirm → Cancel state machine, idempotency, GiST concurrency control, expiry scheduler |
| 6 | Customer Marketplace & Discovery | ✅ **Complete** | PostGIS + pg_trgm search, amenity AND filter, availability-aware search, Next.js marketplace UI |
| 7 | Unified Owner Calendar (M7A: REST + Maintenance; M7B: WebSocket) | ⏳ Upcoming | Real-time calendar, maintenance blocks, WebSocket updates |
| 8 | Staff POS & Offline Bookings | ⏳ Upcoming | Walk-in flow, phone booking, cash recording |
| 9 | Payments & Financial Reporting | ⏳ Upcoming | Razorpay, webhooks, GST invoices, refunds |
| 10 | Testing & Deployment Hardening | ⏳ Upcoming | Testcontainers, k6 load tests, CI/CD, AWS |

---

## Phase 1 — Project Foundation & Infrastructure

**Status: ✅ Complete**  
**Completed:** 2026-11-22

### Acceptance Criteria
- [x] Spring Boot 3.4 starts on port 8080
- [x] Next.js 14 starts on port 3000
- [x] PostgreSQL 16 runs via Docker Compose / WSL2
- [x] Spring Boot connects to PostgreSQL via HikariCP
- [x] Flyway V1 migration executes successfully
- [x] `GET /api/v1/health` returns `{ "status": "UP", "service": "grydfynd-backend" }`
- [x] Frontend calls backend health endpoint and displays real status
- [x] CORS configured for `localhost:3000`
- [x] Spring Actuator enabled at `/actuator/health`

---

## Phase 2 — Authentication, RBAC & Multi-Tenant Foundation

**Status: ✅ Complete**  
**Completed:** 2026-11-22

### Acceptance Criteria
- [x] Flyway `V2__auth_and_tenants.sql` applied successfully (6 tables: `roles`, `users`, `user_global_roles`, `tenants`, `tenant_memberships`, `refresh_sessions`).
- [x] 9 standard platform & tenant roles seeded.
- [x] BCrypt password hashing implemented with email normalization.
- [x] Stateless Spring Security filter chain with short-lived JWT access tokens (15m TTL).
- [x] Refresh tokens (7d TTL) stored only as SHA-256 hex hashes in PostgreSQL with family reuse detection.
- [x] HttpOnly cookie transport (`SameSite=Lax`, `Path=/api/v1/auth`).
- [x] Multi-tenant facility onboarding (`POST /api/v1/tenants`) and staff invitation/revocation.
- [x] Strict tenant isolation (cross-tenant 403 checks, self-revocation prevented).
- [x] Frontend auth provider with in-memory token, silent cookie refresh, and protected route guards.

---

## Phase 3 — Venue, Ground, Operating Hours & Pricing Management

**Status: ✅ Complete**  
**Completed:** 2026-11-22

### Acceptance Criteria
- [x] Flyway migration `V3__venues_grounds_operating_hours_pricing.sql` applied (7 tables: `sports`, `amenities`, `venues`, `venue_amenities`, `grounds`, `operating_hours`, `pricing_rules`).
- [x] Initial sports catalog seeded (10 sports: Football, Cricket, Badminton, Basketball, Tennis, Volleyball, Swimming, Pickleball, Table Tennis, Squash).
- [x] Initial amenities catalog seeded (12 amenities: Parking, Floodlights, Changing Rooms, Washrooms, Drinking Water, Equipment Rental, First Aid, Showers, Seating Area, Cafeteria, Wi-Fi, Lockers).
- [x] Multi-tenant venue management:
  - Create venue with automatic slug generation (`POST /api/v1/tenants/{tenantId}/venues`).
  - List venues belonging strictly to caller's active tenant (`GET /api/v1/tenants/{tenantId}/venues`).
  - Get venue details (`GET /api/v1/venues/{venueId}`).
  - Update venue details & amenities (`PATCH /api/v1/venues/{venueId}`).
  - Update operational status (`PATCH /api/v1/venues/{venueId}/status` -> `ACTIVE`, `MAINTENANCE`, `INACTIVE`, `DRAFT`).
- [x] Ground / Court management:
  - Create ground under venue (`POST /api/v1/venues/{venueId}/grounds`) with sport, enclosure type (`OUTDOOR`, `INDOOR`, `COVERED`), surface type, and capacity.
  - List grounds for a venue (`GET /api/v1/venues/{venueId}/grounds`).
  - Get ground details (`GET /api/v1/grounds/{groundId}`).
  - Update ground details & capacity (`PATCH /api/v1/grounds/{groundId}`).
  - Update ground operational status (`PATCH /api/v1/grounds/{groundId}/status` -> `ACTIVE`, `MAINTENANCE`, `INACTIVE`).
- [x] Operating Hours schedule:
  - Configurable weekly schedule (`POST /api/v1/venues/{venueId}/operating-hours`).
  - Validates opening time strictly before closing time for open days (`openTime < closeTime`).
  - Rejects overlapping operating windows within the same day.
  - Retrieve venue operating hours (`GET /api/v1/venues/{venueId}/operating-hours`).
- [x] Pricing Rules engine:
  - Integer paise storage and API delivery (`price_paise > 0`), formatted as Rupees in UI.
  - Configurable tiers: `REGULAR`, `PEAK`, `OFF_PEAK`, `WEEKEND`, `SPECIAL`.
  - Day-of-week scoping (All Days or Monday..Sunday).
  - Time window definition (`startTime < endTime`).
  - Deterministic priority weighting.
  - Rejection of negative prices and ambiguous overlapping rules with identical priority.
  - Deactivate pricing rule (`DELETE /api/v1/pricing-rules/{ruleId}`).
- [x] Strict Tenant Authorization:
  - Only authenticated `VENUE_OWNER` or `VENUE_MANAGER` members of a tenant can create/update venues, grounds, schedules, or pricing rules.
  - Cross-tenant reads and writes return `403 Forbidden`.
  - Customers attempting venue/ground modifications return `403 Forbidden`.
- [x] Next.js 14 Frontend Implementation:
  - `/owner/venues` — List of facilities for active tenant with switcher and cards.
  - `/owner/venues/new` — Venue creation form with amenity checkboxes.
  - `/owner/venues/[venueId]` — Venue details, amenities, grounds table, and interactive weekly operating hours schedule editor.
  - `/owner/venues/[venueId]/edit` — Venue edit form.
  - `/owner/venues/[venueId]/grounds/new` — Ground creation form with sport selector.
  - `/owner/grounds/[groundId]` — Ground details, status toggle, pricing rules table, and add pricing rule form with INR-to-paise conversion.
- [x] Full Verification:
  - Clean backend test suite passed 14/14 live test scenarios.
  - Frontend production build succeeded for all 13 routes.

---

## Phase 4 — Inventory & Availability Engine

**Status: ✅ Complete**  
**Completed:** 2026-11-29

### Acceptance Criteria
- [x] Flyway migration `V4__inventory_reservations_and_slot_config.sql` applied:
  - Added `slot_duration_minutes` to `grounds` (default 60, constraint 1–480).
  - Created `inventory_reservations` table (UUID, tenant_id, ground_id, start_time, end_time, reservation_type, reservation_status, notes).
  - PostgreSQL GiST exclusion constraint `excl_no_overlapping_reservations` on `(ground_id, tstzrange(start_time, end_time, '[)'))` for blocking statuses (`HELD`, `PAYMENT_PENDING`, `CONFIRMED`, `MAINTENANCE`).
- [x] Backend `inventory` module:
  - Enums: `ReservationType`, `ReservationStatus`, `SlotStatus`.
  - Entity: `InventoryReservation` mapped with Hibernate.
  - Repository: `InventoryReservationRepository` with half-open interval overlap query `findBlockingReservations`.
  - Services:
    - `PricingCalculationService`: Deterministic highest-priority pricing rule selection covering slot start time; day-specific rules preferred over wildcard rules.
    - `SlotGenerationService`: Timezone-aware slot generation across venue operating hours, past-time cutoff, GiST-aware reservation overlap detection, and pricing assignment (`AVAILABLE`, `UNAVAILABLE`, `UNPRICED`, `CLOSED`, `PAST`).
    - `AvailabilityService`: Daily availability query + date-range queries (up to 7 days).
  - Controller: `AvailabilityController` exposing `GET /api/v1/grounds/{groundId}/availability` and `GET /api/v1/grounds/{groundId}/availability/range`.
- [x] Spring Security configuration:
  - Public access to availability endpoints for `ACTIVE` venues and grounds.
  - Authenticated owner access permits previewing non-active / draft grounds.
- [x] Frontend Availability UI:
  - Reusable components: `SlotCard`, `AvailabilityGrid`, `AvailabilityLegend`, `DateSelector`.
  - Owner preview page: `/owner/venues/[venueId]/availability` with ground selector, date navigator, and slot states.
  - Customer public preview page: `/venues/[venueId]/availability`.
- [x] End-to-end integration verification:
  - Verified slot generation and pricing precedence (peak ₹1500 overrides regular ₹1000).
  - Verified `UNPRICED` slots for unconfigured windows.
  - Verified 3-day range availability API.
  - Verified PostgreSQL GiST exclusion constraint blocks overlapping reservations at database level.
  - Verified adjacent half-open reservations succeed.
  - Verified active reservations immediately mark slots `UNAVAILABLE`.
  - Frontend production build succeeded for all 15 routes.

---

## Phase 5 — Booking Engine, Reservation Lifecycle & Concurrency Control

**Status: ✅ Complete**  
**Completed:** 2026-11-30

### Acceptance Criteria
- [x] Flyway migration `V5__booking_details_idempotency_audit.sql` applied (`booking_details`, `idempotency_records`, `reservation_audit_events`, partial expiry index `idx_inv_res_held_expires`).
- [x] Backend `booking` module (`com.grydfynd.booking`):
  - `BookingHoldService`: Hold creation with server-authoritative pricing, lazy expiry of stale holds, and PostgreSQL GiST exclusion constraint (`DataIntegrityViolationException` → `SlotUnavailableException` 409).
  - `IdempotencyService`: Persistent SHA-256 request fingerprinting, exact replay on retry, `422 Unprocessable Entity` on key reuse with different payload.
  - `BookingConfirmationService`: Dev-only confirmation (`grydfynd.booking.dev-confirmation-enabled`) with `HELD → CONFIRMED` state machine validation.
  - `BookingCancellationService`: `HELD`/`CONFIRMED → CANCELLED` transition releasing the GiST slot immediately.
  - `ReservationExpiryService` & `ReservationExpiryScheduler`: Periodic batch expiry sweep (15s interval, `@EnableScheduling`).
  - `BookingService` & `BookingController`: `POST /api/v1/bookings/holds`, `POST /api/v1/bookings/{id}/confirm`, `POST /api/v1/bookings/{id}/cancel`, `GET /api/v1/bookings/me`, `GET /api/v1/bookings/{id}`.
- [x] Documentation created/updated (`docs/booking-engine.md`, `docs/architecture.md`, `docs/milestones.md`, `docs/development-log.md`).
- [x] Frontend Next.js 14 integration (`/checkout/[bookingId]`, `/bookings`, `/bookings/[bookingId]`, interactive `SlotCard` hold creation) — production build succeeded across all 19 routes.
- [x] Live integration & concurrency verification passed (5-way parallel race: 1 × `201`, 4 × `409`; idempotency replay & `422` conflict; confirm → `UNAVAILABLE`; cancel → `AVAILABLE`; adjacent half-open slots).
