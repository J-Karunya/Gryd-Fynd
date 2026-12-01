# GrydFynd — Architecture Decision Record (Audit & Deviations)

> **Audit Date:** 2026-11-30  
> **Purpose:** Document architectural choices made in Milestones 1–6 that diverge from or refine [PLAN.md](../PLAN.md), record technical debt, and surface decisions requiring stakeholder approval before Milestone 7.

---

## ADR-01: Unified `inventory_reservations` Table vs. Separate Holds/Bookings/Maintenance Tables

- **PLAN.md Specification:** Separate `booking_holds`, `bookings`, and `maintenance_blocks` tables, each with its own GiST exclusion constraint.
- **Actual Implementation:** Single authoritative `inventory_reservations` table (`V4`) with `reservation_status` (`HELD`, `PAYMENT_PENDING`, `CONFIRMED`, `MAINTENANCE`, `CANCELLED`, `EXPIRED`) and a single partial GiST exclusion constraint `excl_no_overlapping_reservations`, paired 1:1 with `booking_details` (`V5`) for customer/booking metadata.
- **Rationale:** Prevents cross-table race conditions (e.g., a hold overlapping a maintenance block or confirmed booking) at the PostgreSQL level with one atomic constraint.
- **Impact on Future Milestones:** **Positive.** M7 (Maintenance blocks), M8 (Walk-in POS), and M9 (Payments) all write to `inventory_reservations`.
- **Action Required:** None — preserve this design.

---

## ADR-02: Deferred Redis & RabbitMQ Infrastructure

- **PLAN.md Specification:** 3-layer concurrency defense (Redis `SETNX` + `SELECT FOR UPDATE` + GiST exclusion), Redis slot availability cache, and RabbitMQ + `outbox_events` for async notifications/invoices.
- **Actual Implementation:** PostgreSQL-only concurrency (GiST exclusion constraint + Hibernate/Spring `@Transactional`), no Redis, no RabbitMQ, no `docker-compose.yml` services active (PostgreSQL 16 runs in WSL2 Ubuntu).
- **Rationale:** Avoids premature distributed-system complexity during early milestones while proving the mathematical correctness of the PostgreSQL invariant first (aligns with `PLAN.md` Principle #4: Graceful Degradation).
- **Impact on Future Milestones:**
  - M7–M8 can proceed without Redis/RabbitMQ.
  - M9 (Payments/Invoices) and M10 (500-VU load tests) will need `outbox_events` (and optionally Redis slot caching + RabbitMQ) to meet `<300ms p95` availability and async PDF invoice SLAs.

---

## ADR-03: Authentication & JWT Signing Deviations

- **PLAN.md Specification:** RS256 asymmetric JWTs with private key in AWS Secrets Manager; MSG91 OTP login; Google OAuth 2.0; `TenantContext` ThreadLocal; `SameSite=Strict` cookies.
- **Actual Implementation:**
  - `JwtService.java` uses **HS256** symmetric HMAC-SHA256 with a hardcoded dev fallback secret (`@Value("${grydfynd.security.jwt.secret:default-secret-...}")`).
  - Refresh token uses `HttpOnly`, `SameSite=Lax`, `Path=/api/v1/auth` cookie.
  - Authorization checks use explicit `@AuthenticationPrincipal UserPrincipal` + `TenantMembership` queries rather than a ThreadLocal `TenantContext`.
  - Only email + password registration/login is implemented; OTP and Google OAuth are unimplemented.
- **Technical Debt / Risk:** Hardcoded fallback JWT secret must be removed/rejected in non-dev profiles before staging/production (M10).

---

## ADR-04: Venue, Ground, Operating Hours & Pricing Refinements

- **PLAN.md Specification:** `ground_sports` M:N table; boolean amenity columns on `venues`; `operating_hours` scoped strictly to `ground_id` with `day_of_week 0..6`.
- **Actual Implementation (`V3`, `V4`):**
  - `grounds.sport_id` is a direct `NOT NULL` FK to `sports` (1 sport per ground).
  - Normalized `amenities` + `venue_amenities` M:N join table.
  - `operating_hours` has `venue_id NOT NULL` + nullable `ground_id` and ISO-8601 `day_of_week 1..7`.
  - `pricing_rules` uses `price_paise INTEGER` and `priority INTEGER` with overlap-at-same-priority validation.
- **Impact:** Cleaner and more extensible than `PLAN.md` SQL. No schema rollback needed.

---

## ADR-05: Booking Details `customer_id` Constraint (Blocker for M7/M8 if Unaddressed)

- **Actual Implementation (`V5`):** `booking_details.customer_id UUID NOT NULL REFERENCES users(id)`.
- **Issue for M7 / M8:**
  - **M7 (Maintenance Blocks):** Maintenance blocks do not have a customer; they should be written directly to `inventory_reservations` (`reservation_type = 'MAINTENANCE'`, `reservation_status = 'MAINTENANCE'`) without creating a `booking_details` row.
  - **M8 (Staff POS Walk-in / Phone):** Walk-in customers frequently do not have an existing `users` account. `NOT NULL` on `customer_id` will block walk-in booking creation unless addressed.
- **Decision Required (Before M8):** Either make `booking_details.customer_id` nullable and add `customer_name`/`customer_phone` columns in `V7`/`V8`, OR auto-provision shadow guest `users` records by phone number.

---

## ADR-06: Milestone 6 Discovery Architecture & Approved Deferrals

- **PLAN.md Specification:** `marketplace` / `VenueSearchService`, SSR `/venues/{city}/{sport}/{slug}`, Google Maps view, booking-verified reviews, favourites.
- **Actual Implementation (Completed & Verified in M6):**
  - `com.grydfynd.discovery` (`DiscoveryController`, `DiscoveryService`, `VenueDiscoveryRepository` via `NamedParameterJdbcTemplate` + PostGIS + `pg_trgm`).
  - `V6__marketplace_discovery.sql` applied on `grydfynd` and `grydfynd_test`.
  - Amenity filtering uses **AND semantics** (venue must possess all selected `amenityIds`).
  - Availability-aware discovery (`date`, `startTime`, `endTime`) uses set-based batch queries across `OperatingHoursRepository`, `PricingRuleRepository`, and `InventoryReservationRepository`, delegating pricing resolution to `PricingCalculationService` before pagination.
  - `VenueService.createVenue` and `updateVenue` synchronize `venues.location` (`GEOGRAPHY(POINT, 4326)`) via `VenueRepository.syncLocation` (`ST_MakePoint(lng, lat)`).
  - **Approved Deferral:** Dedicated SEO SSR slug routes `/venues/{city}/{sport}/{slug}` are deferred to a future SEO milestone; existing `/venues/[venueId]` route is preserved.

---

## ADR-07: Technical Debt Register

| # | Item | Severity | Location | Status / Target Milestone |
|---|---|---|---|---|
| 1 | `VenueDiscoveryRepository.java` compilation error + unapplied `V6` | **Resolved** | `discovery/repository/VenueDiscoveryRepository.java`, `V6` | **Resolved in M6** |
| 2 | Zero unit/integration tests beyond `contextLoads()` | **Resolved (Baseline)** | `backend/src/test/java/` (`grydfynd_test`) | **8/8 PostgreSQL tests passing (M6)**; expand in M7+ & M10 |
| 3 | Cross-user booking access returns `401` instead of `403` | **Medium** | `BookingConfirmationService`, `BookingService`, `GlobalExceptionHandler` | **M7 / M10** |
| 4 | `ReservationExpiryService` does not check `PAYMENT_PENDING` | **High (for M9)** | `booking/service/ReservationExpiryService.java` | **M9** |
| 5 | Hardcoded HS256 JWT fallback secret | **High (for Prod)** | `auth/security/JwtService.java` | **M10** |
| 6 | No `MaintenanceBlockService` / controller for `MAINTENANCE` rows | **High (for M7A)** | `inventory` / `booking` | **M7A** |
| 7 | `BookingSource` missing `WHATSAPP`, `EXTERNAL_MANUAL` | **Medium (for M8)** | `booking/enums/BookingSource.java` | **M8** |

---

## 8. Approved Architectural Decisions (2026-11-30)

1. **Milestone 6 Gate:** Completed and verified before Milestone 7.
2. **Walk-in Customer Modeling (for M8):** Approved making `booking_details.customer_id` nullable with `customer_name`/`customer_phone` snapshots (deferred to **Milestone 8**).
3. **Milestone 7 Split:** **M7A** (REST calendar + maintenance block operations) followed by **M7B** (WebSocket real-time synchronization).
4. **Automated Testing Standard:** JUnit 5 + real PostgreSQL integration testing (`grydfynd_test`) is mandatory from Milestone 6 onward.
5. **Deferred Infrastructure:** Redis, RabbitMQ, and transactional outbox remain deferred and tracked in the roadmap.
