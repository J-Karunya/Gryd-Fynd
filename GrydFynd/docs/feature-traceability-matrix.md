# GrydFynd — Feature Traceability Matrix

> **Audit Date:** 2026-11-30  
> **Baseline:** [PLAN.md](../PLAN.md) Section 5 (Complete Feature Inventory, Modules A–L)  
> **Statuses Used:**
> - `IMPLEMENTED AND VERIFIED` — Code exists, compiles, migrated, and verified end-to-end.
> - `IMPLEMENTED BUT UNVERIFIED` — Code exists & compiles, not yet verified by automated/live test.
> - `PARTIALLY IMPLEMENTED` — Some slices exist, or code exists on disk uncompiled/unmigrated (e.g., M6 draft).
> - `NOT IMPLEMENTED` — Not yet built.
> - `INTENTIONALLY DEFERRED` — Deferred to a post-MVP / later milestone per roadmap.
> - `ARCHITECTURE MODIFIED` — Implemented using a different architectural mechanism than `PLAN.md`.

---

## Module A: User Management & Authentication

| Feature | Priority | PLAN.md Phase | Status | Dev Milestone | Evidence & Files | Deviation / Notes | Proposed Milestone |
|---|---|---|---|---|---|---|---|
| Email + password registration | P0 | MVP | `IMPLEMENTED AND VERIFIED` | M2 | `AuthController.register`, `AuthService`, `V2__auth_and_tenants.sql` (`users`) | Password required (`NOT NULL` in `V2`) | Done (M2) |
| Mobile OTP login/registration (MSG91) | P0 | MVP | `NOT IMPLEMENTED` | — | — | Deferred during M2 email/password MVP auth | M11 |
| Google OAuth 2.0 | P1 | MVP | `NOT IMPLEMENTED` | — | — | No OAuth columns in `V2` `users` | M11 |
| JWT authentication with refresh token rotation | P0 | MVP | `IMPLEMENTED AND VERIFIED` | M2 | `JwtService`, `RefreshTokenService`, `refresh_sessions` (`V2`) | HS256 instead of RS256; HttpOnly cookie + family reuse detection | Done (M2); harden to RS256 in M10 |
| Role-based access control (9 roles) | P0 | MVP | `IMPLEMENTED AND VERIFIED` | M2 | `RoleType.java`, `V2` `roles` table (9 roles seeded) | Matches all 9 roles | Done (M2) |
| Multi-tenant permission isolation | P0 | MVP | `IMPLEMENTED AND VERIFIED` | M2, M3 | `TenantService`, `VenueService.verifyTenantAccess`, `tenant_memberships` | Service-layer check + membership table (no ThreadLocal `TenantContext`) | Done (M2/M3) |
| User profile (name, photo, phone, language) | P0 | MVP | `PARTIALLY IMPLEMENTED` | M2 | `UserController` (`/me`), `User.java` (`fullName`, `phone`, `profilePhotoUrl`, `languagePreference`) | Profile GET/PATCH works; photo upload (S3) & i18n switching not implemented | M11 / M13 |
| Email & phone verification | P0 | MVP | `NOT IMPLEMENTED` | — | `email_verified`, `phone_verified` columns exist in `V2` `users` | Columns exist (`DEFAULT FALSE`) but no verification flow/endpoints | M11 |
| Password reset via email | P0 | MVP | `NOT IMPLEMENTED` | — | — | No forgot/reset password endpoints | M11 |
| Session management & active device list | P1 | MVP | `NOT IMPLEMENTED` | — | `refresh_sessions` exists in `V2` | No endpoint to list active devices/sessions | M11 |
| Force logout all devices | P1 | MVP | `NOT IMPLEMENTED` | — | `RefreshTokenService` supports family revocation | No `/logout-all` endpoint | M11 |
| Account suspension (admin action) | P0 | MVP | `PARTIALLY IMPLEMENTED` | M2 | `AccountStatus` enum & `users.account_status` (`V2`) | Column/enum exist; no admin suspension API | M12 |
| Soft account deletion (DPDP Act) | P1 | MVP | `PARTIALLY IMPLEMENTED` | M2 | `users.deleted_at` column (`V2`) | Column exists; no customer self-delete or 30-day anonymization job | M11 |
| Privacy & marketing consent management | P1 | MVP | `NOT IMPLEMENTED` | — | — | `marketing_consent`, `whatsapp_consent` omitted from `V2` | M11 |
| Staff sub-accounts under venue tenant | P0 | MVP | `IMPLEMENTED AND VERIFIED` | M2 | `TenantController` (`POST/GET/DELETE /tenants/{id}/members`), `tenant_memberships` | Uses `tenant_memberships` instead of `staff_assignments` | Done (M2) |
| No-show count tracking | P1 | MVP | `NOT IMPLEMENTED` | — | — | `no_show_count` omitted from `V2`; depends on QR check-in | M12 |

---

## Module B: Venue Discovery & Search

| Feature | Priority | PLAN.md Phase | Status | Dev Milestone | Evidence & Files | Deviation / Notes | Proposed Milestone |
|---|---|---|---|---|---|---|---|
| Full-text venue search | P0 | MVP | `IMPLEMENTED AND VERIFIED` | M6 | `V6__marketplace_discovery.sql` (`pg_trgm` GIN indexes), `VenueDiscoveryRepository.java` | Verified via `DiscoveryIntegrationTest` + live API | Done (M6) |
| GPS-based nearby venue discovery (PostGIS) | P0 | MVP | `IMPLEMENTED AND VERIFIED` | M6 | `V6` (`location GEOGRAPHY(POINT, 4326)`), `VenueDiscoveryRepository` (`ST_DWithin`/`ST_Distance`), `VenueService` + `VenueRepository.syncLocation` | Syncs on create & update; verified via `DiscoveryIntegrationTest` | Done (M6) |
| Filter: sport, date+time, price, facilities | P0 | MVP | `IMPLEMENTED AND VERIFIED` | M6 | `DiscoveryService` (set-based batch availability + `PricingCalculationService`), `VenueDiscoveryRepository` (`amenityIds` AND filter), `FilterSidebar.tsx` | Zero N+1 batch evaluation before pagination; verified in `DiscoveryIntegrationTest` | Done (M6) |
| Map view (Google Maps JS API) | P1 | MVP | `NOT IMPLEMENTED` | — | — | Not started in M6 | M12 |
| Venue photo gallery (S3) | P0 | MVP | `PARTIALLY IMPLEMENTED` | M6 | `V6` (`venue_images` table), `VenueDetailDto.galleryImages` | Metadata table drafted in `V6`; no owner upload UI or S3 integration | M6 (metadata) / M10 (S3) |
| Venue video tour | P2 | Phase 2 | `INTENTIONALLY DEFERRED` | — | — | Post-MVP | M13+ |
| Ground dimensions & surface details | P1 | MVP | `PARTIALLY IMPLEMENTED` | M3, M6 | `Ground.java` (`groundType`, `surfaceType`, `capacity`), `PublicGroundDto.java` | `length_meters`, `width_meters` omitted from `V3` `grounds` | M6 / M12 |
| Facilities checklist (amenities) | P1 | MVP | `IMPLEMENTED AND VERIFIED` | M3 | `V3` (`amenities`, `venue_amenities`), `CatalogController` | Normalized M:N table instead of boolean columns | Done (M3) |
| Equipment availability display | P1 | MVP | `INTENTIONALLY DEFERRED` | — | — | Deferred with Module G | M13 |
| Ratings & reviews (booking-verified only) | P1 | MVP | `NOT IMPLEMENTED` | — | — | Excluded from M6 scope | M12 |
| Verified venue badge (admin-assigned) | P1 | MVP | `NOT IMPLEMENTED` | — | — | No `is_verified` column in `venues` | M12 |
| Venue comparison (up to 3) | P2 | Phase 2 | `INTENTIONALLY DEFERRED` | — | — | Post-MVP | M13+ |
| Favourite venues | P1 | MVP | `NOT IMPLEMENTED` | — | — | Excluded from M6 | M12 |
| Recently viewed venues | P2 | Phase 2 | `INTENTIONALLY DEFERRED` | — | — | Post-MVP | M13+ |
| SEO-friendly public venue pages (SSR) | P0 | MVP | `INTENTIONALLY DEFERRED` | M6 | `frontend/src/app/venues/[venueId]/page.tsx` | Functional UUID venue detail route preserved; dedicated SEO SSR slug routes `/venues/{city}/{sport}/{slug}` deferred per audit approval | M12 |
| City + sport landing pages (programmatic SEO) | P1 | MVP | `NOT IMPLEMENTED` | — | — | `/venues/[city]/[sport]` not created | M6 / M12 |
| OpenGraph + Schema.org structured data | P1 | MVP | `NOT IMPLEMENTED` | — | — | Not created | M6 / M12 |

---

## Module C: Centralized Booking Calendar

| Feature | Priority | PLAN.md Phase | Status | Dev Milestone | Evidence & Files | Deviation / Notes | Proposed Milestone |
|---|---|---|---|---|---|---|---|
| Unified inventory (single source of truth) | P0 | MVP | `IMPLEMENTED AND VERIFIED` | M4, M5 | `V4` (`inventory_reservations` + `excl_no_overlapping_reservations`), `BookingHoldService` | Single table instead of 3 tables (`ARCHITECTURE MODIFIED`) | Done (M4/M5) |
| Online booking (player self-service) | P0 | MVP | `IMPLEMENTED AND VERIFIED` | M5 | `BookingController`, `SlotCard.tsx`, `/checkout/[bookingId]` | Uses dev-only confirmation flag in M5; Razorpay in M9 | Done (M5) |
| Walk-in booking (staff ≤3 taps) | P0 | MVP | `NOT IMPLEMENTED` | — | `BookingSource.WALK_IN` enum exists | Staff POS terminal & API pending | M8 |
| Phone booking entry (staff) | P0 | MVP | `NOT IMPLEMENTED` | — | `BookingSource.PHONE` enum exists | Staff POS terminal & API pending | M8 |
| Owner-created booking | P0 | MVP | `NOT IMPLEMENTED` | — | — | Pending M7/M8 | M7 / M8 |
| WhatsApp booking (staff-assisted entry) | P0 | MVP | `NOT IMPLEMENTED` | — | — | `WHATSAPP` not yet in `BookingSource` | M8 |
| External marketplace booking (manual entry) | P1 | MVP | `NOT IMPLEMENTED` | — | — | `EXTERNAL_MANUAL` not yet in `BookingSource` | M8 |
| External marketplace booking (API adapter) | P2 | Phase 2 | `INTENTIONALLY DEFERRED` | — | — | Playo/Hudle APIs deferred | M15 |
| Maintenance block / ground closure | P0 | MVP | `PARTIALLY IMPLEMENTED` | M4 | `ReservationStatus.MAINTENANCE` in `V4` GiST constraint & enum | DB constraint enforces it, but no service/controller/UI to create or remove blocks | M7 |
| Recurring booking (academy/team weekly) | P1 | Phase 2 | `INTENTIONALLY DEFERRED` | — | — | Deferred to Phase 2 / M17 | M17 |
| Daily / weekly / monthly calendar views | P0 | MVP | `NOT IMPLEMENTED` | — | — | Only customer/owner single-ground availability grid exists (`M4`) | M7 |
| Multi-ground simultaneous view | P0 | MVP | `NOT IMPLEMENTED` | — | — | — | M7 |
| Color-coded status (HELD/CONFIRMED/CANCELLED/MAINTENANCE) | P0 | MVP | `PARTIALLY IMPLEMENTED` | M4 | `SlotCard.tsx`, `AvailabilityLegend.tsx` | Shows `AVAILABLE`/`UNAVAILABLE`/`CLOSED`/`UNPRICED`/`PAST`; owner calendar breakdown pending | M7 |
| Payment status on calendar | P0 | MVP | `NOT IMPLEMENTED` | — | — | Depends on M7 + M9 | M7 / M9 |
| Booking source tag (ONLINE/WALK-IN/PLAYO) | P0 | MVP | `PARTIALLY IMPLEMENTED` | M5 | `BookingDetails.bookingSource` (`V5`) | Stored on `booking_details`; not yet displayed on owner calendar | M7 |
| Real-time WebSocket calendar updates | P0 | MVP | `NOT IMPLEMENTED` | — | — | No WebSocket dependency or handler | M7 |
| Conflict detection | P0 | MVP | `IMPLEMENTED AND VERIFIED` | M4, M5 | `V4` GiST exclusion + `InventoryReservationRepository.findBlockingReservations` | Live 5-way concurrency verified (1 × 201, 4 × 409) | Done (M4/M5) |
| 10-minute hold with countdown timer | P0 | MVP | `IMPLEMENTED AND VERIFIED` | M5 | `BookingHoldService` (`holdDurationMinutes=10`), `HoldCountdown.tsx` | Clock-skew compensated countdown | Done (M5) |
| Hold expiry & slot release | P0 | MVP | `IMPLEMENTED AND VERIFIED` | M5 | `ReservationExpiryScheduler` (15s), `ReservationExpiryService`, lazy expiry | Payment-aware check deferred until M9 | Done (M5); extend in M9 |
| Waitlist management | P1 | Phase 2 | `INTENTIONALLY DEFERRED` | — | — | Post-MVP | M14 |
| Rescheduling workflow | P1 | MVP | `NOT IMPLEMENTED` | — | — | No reschedule endpoint or UI | M7 |
| Cancellation workflow | P0 | MVP | `IMPLEMENTED AND VERIFIED` | M5 | `BookingCancellationService`, `CancellationDialog.tsx` | Releases slot immediately; refund policy calculation deferred to M9 | Done (M5); extend in M9 |
| Booking history & audit | P0 | MVP | `IMPLEMENTED AND VERIFIED` | M5 | `BookingService.getMyBookings`, `ReservationAuditEvent`, `/bookings` | Immutable audit rows on state transitions | Done (M5) |
| Integration adapter framework (pluggable) | P0 | MVP | `NOT IMPLEMENTED` | — | — | No `BookingChannelAdapter` interface yet | M8 / M15 |
| Staff activity tracking on calendar | P1 | MVP | `PARTIALLY IMPLEMENTED` | M5 | `reservation_audit_events.actor_user_id` (`V5`) | Captured in DB; not surfaced in owner calendar UI | M7 / M8 |

---

## Module D: Payment Management

| Feature | Priority | PLAN.md Phase | Status | Dev Milestone | Evidence & Files | Deviation / Notes | Proposed Milestone |
|---|---|---|---|---|---|---|---|
| Razorpay payment order creation | P0 | MVP | `NOT IMPLEMENTED` | — | — | Dev-only confirmation used in M5 | M9 |
| UPI (Collect, Intent, QR) | P0 | MVP | `NOT IMPLEMENTED` | — | — | — | M9 |
| Card (debit/credit) & Net banking | P0/P1 | MVP | `NOT IMPLEMENTED` | — | — | — | M9 |
| Advance (token) & Full payment | P0 | MVP | `NOT IMPLEMENTED` | — | — | — | M9 |
| Outstanding balance tracking + collection | P0 | MVP | `NOT IMPLEMENTED` | — | — | — | M8 / M9 |
| Razorpay webhook (idempotent) + HMAC-SHA256 | P0 | MVP | `NOT IMPLEMENTED` | — | — | — | M9 |
| Cash & manual offline UPI recording by staff | P0 | MVP | `NOT IMPLEMENTED` | — | — | — | M8 |
| Refund calculation & Razorpay refund API | P0 | MVP | `NOT IMPLEMENTED` | — | — | — | M9 |
| Platform commission, settlement & 18% GST calculation | P0 | MVP | `NOT IMPLEMENTED` | — | — | — | M9 |
| Payment reconciliation & orphaned payment recovery | P0 | MVP | `NOT IMPLEMENTED` | — | — | — | M9 |
| Duplicate payment prevention (idempotency) | P0 | MVP | `PARTIALLY IMPLEMENTED` | M5 | `idempotency_records` (`V5`) for hold creation | Payment-level idempotency (`webhook_events`) pending | M9 |
| Split payment across team members | P2 | Phase 2 | `INTENTIONALLY DEFERRED` | — | — | Post-MVP | M13+ |
| Payment history per booking & owner dashboard | P0/P1 | MVP | `NOT IMPLEMENTED` | — | — | — | M9 |

---

## Module E: Invoice & Accounting

| Feature | Priority | PLAN.md Phase | Status | Dev Milestone | Evidence & Files | Deviation / Notes | Proposed Milestone |
|---|---|---|---|---|---|---|---|
| Auto GST invoice, sequential numbering, receipts, credit notes | P0 | MVP | `NOT IMPLEMENTED` | — | — | — | M9 |
| Async PDF generation (iText/PDFBox) & email delivery | P0 | MVP | `NOT IMPLEMENTED` | — | — | — | M9 |
| WhatsApp PDF sharing | P1 | Phase 2 | `INTENTIONALLY DEFERRED` | — | — | Post-MVP | M11 / Phase 2 |
| Invoice download, duplicate prevention, audit trail, reports | P0/P1 | MVP | `NOT IMPLEMENTED` | — | — | — | M9 |

---

## Modules F, G, H: Memberships, Equipment & Open Games (All Phase 2)

| Module | Features | Priority | PLAN.md Phase | Status | Proposed Milestone |
|---|---|---|---|---|---|
| **F: Memberships** | Plans, purchase, discounts, atomic credits, expiry, auto-renew, cancel | P1/P2 | Phase 2 | `INTENTIONALLY DEFERRED` | M13 |
| **G: Equipment** | Venue catalog, atomic stock, booking reservation, return, damage, low-stock alerts | P1/P2 | Phase 2 | `INTENTIONALLY DEFERRED` | M13 |
| **H: Open Games** | Host game, guaranteed/fill-to-confirm, join, approval, waitlist, QR check-in, concurrency | P0/P1 | Phase 2 | `INTENTIONALLY DEFERRED` | M14 |

---

## Module I: SEO & Marketing

| Feature | Priority | PLAN.md Phase | Status | Dev Milestone | Evidence & Files | Proposed Milestone |
|---|---|---|---|---|---|---|
| SEO URL `/venues/{city}/{sport}/{slug}`, SSR meta, canonicals | P0 | MVP | `NOT IMPLEMENTED` | — | Current routes use `/venues/[venueId]` | M6 / M12 |
| XML sitemap, `robots.txt`, Schema.org, OpenGraph, city+sport pages | P0/P1 | MVP | `NOT IMPLEMENTED` | — | — | M6 / M12 |
| Coupons, Referrals, Abandoned recovery, Peak analytics, WA marketing | P1/P2 | Phase 2 | `INTENTIONALLY DEFERRED` | — | — | M12 / M13 |

---

## Module J: Notifications

| Feature | Priority | PLAN.md Phase | Status | Dev Milestone | Evidence & Files | Proposed Milestone |
|---|---|---|---|---|---|---|
| Booking/payment/expiry/cancel/refund/reminder notifications (SMS/Email/WA) | P0/P1 | MVP | `NOT IMPLEMENTED` | — | — | M11 |
| Transactional Outbox pattern (`outbox_events` + RabbitMQ) | P0 | MVP | `NOT IMPLEMENTED` | — | — | M9 / M11 |
| Push notifications (FCM) & membership expiry reminder | P1 | Phase 2 | `INTENTIONALLY DEFERRED` | — | — | M11 / M13 |

---

## Module K: Platform Administration

| Feature | Priority | PLAN.md Phase | Status | Dev Milestone | Evidence & Files | Proposed Milestone |
|---|---|---|---|---|---|---|
| Owner & venue verification (KYC), customer mgmt, commission, settlements, disputes | P0 | MVP | `NOT IMPLEMENTED` | — | `/admin/dashboard` is a static placeholder page (`M2`) | M12 |
| Integration health, audit log viewer, system health dashboard | P0/P1 | MVP | `PARTIALLY IMPLEMENTED` | M1, M5 | `/actuator/health` & `/api/v1/health` exist; UI/log viewer missing | M12 |

---

## Module L: Additional Features

| Feature | Priority | PLAN.md Phase | Status | Dev Milestone | Evidence & Files | Proposed Milestone |
|---|---|---|---|---|---|---|
| Multi-location owner management | P0 | MVP | `IMPLEMENTED AND VERIFIED` | M2, M3 | `/owner/venues` switcher, `TenantService`, `VenueService` | Done (M3) |
| QR digital pass, QR check-in, no-show tracking | P1 | MVP | `NOT IMPLEMENTED` | — | — | M8 / M12 |
| Support ticket system | P2 | MVP | `NOT IMPLEMENTED` | — | — | M12 |
| Dynamic pricing (rule-based), attendance, expenses, P&L, CRM, fraud, disputes, i18n, offline PWA, AI assistant | P1/P2 | Phase 2 | `INTENTIONALLY DEFERRED` | — | Static `pricing_rules` implemented in M3; dynamic occupancy pricing deferred | M13–M16 |
| Demand forecasting (Python ML), Player chatbot | P2/P3 | Phase 3 | `INTENTIONALLY DEFERRED` | — | — | M16 |
