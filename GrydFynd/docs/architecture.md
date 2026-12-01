# GrydFynd — System Architecture (Phase 5)

## Overview

GrydFynd is a **multi-tenant SaaS platform** for sports facility booking in India.
It follows a **Modular Monolith** architecture: a single deployable Java Spring Boot
application with clearly separated domain modules, extraction-ready for microservices
when scale demands it.

## Guiding Principle: Calendar is King

> Every booking channel — walk-ins, phone calls, app, marketplace, third-party platforms —
> must write to and read from the same PostgreSQL-backed inventory service.
> No channel may confirm a slot it did not lock in the authoritative store.

## Technology Stack

| Layer | Technology | Reason |
|-------|-----------|--------|
| Backend language | Java 21 (LTS) | Type safety, JVM maturity, Spring ecosystem |
| Backend framework | Spring Boot 3.4 | Auto-configuration, production-ready |
| Security framework | Spring Security 6.4 + JJWT 0.12.6 | Stateless authentication, RBAC, HMAC-SHA256 |
| Password hashing | BCrypt (strength 12) | Secure salted password hashing |
| ORM | Spring Data JPA / Hibernate | Declarative persistence, JPQL queries |
| Database migrations | Flyway | Version-controlled, audit-trailed schema changes |
| Primary database | PostgreSQL 16 | ACID, `EXCLUDE USING gist` anti-double-booking constraint |
| Frontend framework | Next.js 14 (App Router) | SSR for SEO, React, TypeScript |
| Styling | Tailwind CSS 3 | Utility-first, consistent design system |
| Containerization | Docker + Docker Compose | Reproducible local dev environment |
| Currency unit | Integer paise (INR) | Zero floating-point representation errors |

---

## Modular Monolith Package Structure

```
com.grydfynd/
├── GrydFyndApplication.java     ← Entry point
├── config/                      ← Cross-cutting config (WebConfig, CORS)
├── common/                      ← Shared exceptions (GlobalExceptionHandler)
│
├── auth/                        ← Phase 2: Authentication & RBAC
│   ├── config/                  ← SecurityConfig, EntryPoint, AccessDeniedHandler
│   ├── controller/              ← AuthController, UserController
│   ├── service/                 ← AuthService, JwtService, RefreshTokenService
│   ├── repository/              ← UserRepository, RefreshSessionRepository
│   ├── entity/                  ← User, RefreshSession
│   ├── dto/                     ← RegisterRequest, LoginRequest, AuthResponse, etc.
│   ├── security/                ← UserPrincipal, JwtAuthenticationFilter
│   └── enums/                   ← RoleType, AccountStatus, MembershipStatus
│
├── tenant/                      ← Phase 2: Multi-Tenancy & Venue Staff
│   ├── controller/              ← TenantController
│   ├── service/                 ← TenantService
│   ├── repository/              ← TenantRepository, TenantMembershipRepository
│   ├── entity/                  ← Tenant, TenantMembership
│   ├── dto/                     ← TenantCreateRequest, TenantResponse, AddStaffRequest
│   └── enums/                   ← TenantStatus
│
├── venue/                       ← Phase 3: Venues, Grounds, Operating Hours & Pricing
│   ├── controller/              ← CatalogController, VenueController, GroundController
│   ├── service/                 ← CatalogService, VenueService, GroundService, OperatingHoursService, PricingRuleService
│   ├── repository/              ← SportRepository, AmenityRepository, VenueRepository, GroundRepository, OperatingHoursRepository, PricingRuleRepository
│   ├── entity/                  ← Sport, Amenity, Venue, Ground, OperatingHours, PricingRule
│   ├── dto/                     ← CreateVenueRequest, VenueResponse, CreateGroundRequest, GroundResponse, OperatingHoursBatchRequest, PricingRuleRequest, etc.
│   └── enums/                   ← VenueStatus, GroundStatus, GroundType, PricingRuleType
│
├── inventory/                   ← Phase 4: Inventory & Availability Engine
│   ├── controller/              ← AvailabilityController (/api/v1/grounds/{id}/availability)
│   ├── service/                 ← AvailabilityService, SlotGenerationService, PricingCalculationService
│   ├── repository/              ← InventoryReservationRepository (half-open range queries)
│   ├── entity/                  ← InventoryReservation (authoritative inventory with GiST exclusion)
│   ├── dto/                     ← GroundAvailabilityResponse, SlotDto
│   └── enums/                   ← ReservationType, ReservationStatus, SlotStatus
│
├── booking/                     ← Phase 5: Booking Engine, Concurrency & Lifecycle
│   ├── controller/              ← BookingController (/api/v1/bookings/**)
│   ├── service/                 ← BookingHoldService, BookingConfirmationService, BookingCancellationService, BookingService, IdempotencyService, ReservationExpiryService
│   ├── scheduler/               ← ReservationExpiryScheduler (periodic hold expiry sweep)
│   ├── repository/              ← BookingDetailsRepository, IdempotencyRecordRepository, ReservationAuditEventRepository
│   ├── entity/                  ← BookingDetails, IdempotencyRecord, ReservationAuditEvent
│   ├── dto/                     ← CreateHoldRequest, CancelBookingRequest, BookingResponse, BookingListResponse
│   ├── exception/               ← SlotUnavailableException, InvalidBookingStateException, IdempotencyConflictException
│   └── enums/                   ← BookingSource, ActorType
│
│ ── COMPLETED MILESTONES (M1–M6) ───────────────────────────
├── discovery/                   ← Phase 6: Public Customer Marketplace & Discovery
│   ├── controller/              ← DiscoveryController (/api/v1/discovery/**)
│   ├── service/                 ← DiscoveryService (metadata + set-based availability-aware search)
│   ├── repository/              ← VenueDiscoveryRepository (NamedParameterJdbcTemplate + PostGIS + pg_trgm)
│   ├── dto/                     ← VenueSearchRequest, VenueSummaryDto, VenueDetailDto, PublicGroundDto, DiscoveryPageResponse
│   └── enums/                   ← SortMode (RELEVANCE, DISTANCE_ASC, PRICE_ASC, PRICE_DESC, NAME_ASC)
│
│ ── FUTURE MODULES (M7+) ───────────────────────────────────
├── calendar/                    ← Phase 7 (M7A REST/Maintenance, M7B WebSocket)
├── staff/                       ← Phase 8: Staff POS terminal
├── payment/                     ← Phase 9: Razorpay, webhooks
└── analytics/                   ← Phase 10: Reporting, ML bridge
```

---

## Entity Relational Hierarchy (Phase 4)

```
Tenants (1)
  └── Venues (1..N)
        ├── Venue Amenities (M..N with Amenities Catalog)
        ├── Operating Hours (1..7 days per venue)
        └── Grounds / Courts (1..N, slot_duration_minutes)
              ├── Sport (M..1 with Sports Catalog)
              ├── Pricing Rules (1..N, integer paise, priority-ranked)
              └── Inventory Reservations (1..N, GiST exclusion [start, end))
```

---

## Concurrency & Anti-Double-Booking Guard (GiST Exclusion)

To enforce "Calendar is King", PostgreSQL level anti-concurrency is achieved via a GiST exclusion constraint on `inventory_reservations`:
```sql
ALTER TABLE inventory_reservations
    ADD CONSTRAINT excl_no_overlapping_reservations
    EXCLUDE USING gist (
        ground_id WITH =,
        tstzrange(start_time, end_time, '[)') WITH &&
    )
    WHERE (reservation_status IN ('HELD', 'PAYMENT_PENDING', 'CONFIRMED', 'MAINTENANCE'));
```
- Half-open interval `[)` allows back-to-back bookings (e.g. 10:00–11:00 and 11:00–12:00) without collision.
- Any concurrent overlapping reservation for the same ground triggers `ERROR 23P01 exclusion_violation` deterministically.
- Non-blocking statuses (`CANCELLED`, `EXPIRED`) do not participate in the constraint index.
