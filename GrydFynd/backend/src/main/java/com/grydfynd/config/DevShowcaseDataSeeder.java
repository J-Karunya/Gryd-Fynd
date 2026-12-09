package com.grydfynd.config;

import com.grydfynd.auth.entity.User;
import com.grydfynd.auth.repository.UserRepository;
import com.grydfynd.booking.entity.BookingDetails;
import com.grydfynd.booking.enums.BookingSource;
import com.grydfynd.booking.repository.BookingDetailsRepository;
import com.grydfynd.booking.service.BookingCancellationService;
import com.grydfynd.booking.service.ReservationAcquisitionService;
import com.grydfynd.financial.posting.FinancialPostingService;
import com.grydfynd.inventory.dto.CreateMaintenanceBlockRequest;
import com.grydfynd.inventory.service.MaintenanceService;
import com.grydfynd.opengame.dto.CreateOpenGameRequest;
import com.grydfynd.opengame.dto.JoinOpenGameRequest;
import com.grydfynd.opengame.dto.OpenGameDetailResponse;
import com.grydfynd.opengame.enums.SkillLevel;
import com.grydfynd.opengame.repository.OpenGameRepository;
import com.grydfynd.opengame.service.OpenGameService;
import com.grydfynd.payment.entity.PaymentRecord;
import com.grydfynd.payment.enums.BookingPaymentOutcome;
import com.grydfynd.payment.enums.PaymentMethod;
import com.grydfynd.payment.enums.PaymentRecordStatus;
import com.grydfynd.payment.enums.PaymentVerificationType;
import com.grydfynd.payment.repository.PaymentRecordRepository;
import com.grydfynd.pos.dto.CreateAssistedBookingRequest;
import com.grydfynd.pos.service.AssistedBookingService;
import com.grydfynd.venue.entity.Ground;
import com.grydfynd.venue.repository.GroundRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Seeds realistic demo accounts, confirmed online bookings, walk-in/phone POS bookings,
 * maintenance blocks, cancellations/refunds, financial ledger postings, and Open Games
 * so every workflow in GrydFynd can be tested right after startup in the dev profile.
 */
@Component
@Profile("dev")
@Order(60)
public class DevShowcaseDataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DevShowcaseDataSeeder.class);
    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");

    private final NamedParameterJdbcTemplate jdbc;
    private final PasswordEncoder passwordEncoder;
    private final TransactionTemplate txTemplate;
    private final UserRepository userRepository;
    private final GroundRepository groundRepository;
    private final BookingDetailsRepository bookingDetailsRepository;
    private final PaymentRecordRepository paymentRecordRepository;
    private final ReservationAcquisitionService acquisitionService;
    private final FinancialPostingService financialPostingService;
    private final AssistedBookingService assistedBookingService;
    private final MaintenanceService maintenanceService;
    private final BookingCancellationService cancellationService;
    private final OpenGameService openGameService;
    private final OpenGameRepository openGameRepository;

    public DevShowcaseDataSeeder(
            NamedParameterJdbcTemplate jdbc,
            PasswordEncoder passwordEncoder,
            PlatformTransactionManager txManager,
            UserRepository userRepository,
            GroundRepository groundRepository,
            BookingDetailsRepository bookingDetailsRepository,
            PaymentRecordRepository paymentRecordRepository,
            ReservationAcquisitionService acquisitionService,
            FinancialPostingService financialPostingService,
            AssistedBookingService assistedBookingService,
            MaintenanceService maintenanceService,
            BookingCancellationService cancellationService,
            OpenGameService openGameService,
            OpenGameRepository openGameRepository) {
        this.jdbc = jdbc;
        this.passwordEncoder = passwordEncoder;
        this.txTemplate = new TransactionTemplate(txManager);
        this.userRepository = userRepository;
        this.groundRepository = groundRepository;
        this.bookingDetailsRepository = bookingDetailsRepository;
        this.paymentRecordRepository = paymentRecordRepository;
        this.acquisitionService = acquisitionService;
        this.financialPostingService = financialPostingService;
        this.assistedBookingService = assistedBookingService;
        this.maintenanceService = maintenanceService;
        this.cancellationService = cancellationService;
        this.openGameService = openGameService;
        this.openGameRepository = openGameRepository;
    }

    @Override
    public void run(ApplicationArguments args) {
        try {
            User owner = ensureShowcaseUsersAndStaff();
            if (owner == null) {
                log.warn("DevShowcaseDataSeeder skipped: showcase owner/tenant not found");
                return;
            }

            boolean openGamesAlreadySeeded = openGameRepository.count() > 0;

            User arjun = userRepository.findByEmailActive("player@grydfynd.in").orElseThrow();
            User kabir = userRepository.findByEmailActive("kabir@grydfynd.in").orElseThrow();
            User priya = userRepository.findByEmailActive("priya@grydfynd.in").orElseThrow();
            User siddharth = userRepository.findByEmailActive("siddharth@grydfynd.in").orElseThrow();
            User staff = userRepository.findByEmailActive("staff@grydfynd.in").orElseThrow();

            UUID tenantId = findShowcaseTenantId();
            if (tenantId == null) {
                return;
            }

            Ground mumbaiCricket = findGround("wankhede-box-cricket-mumbai", "CRICKET");
            Ground mumbaiFootball = findGround("wankhede-box-cricket-mumbai", "FOOTBALL");
            Ground hyderabadBadminton = findGround("hitech-smash-badminton-hyderabad", "BADMINTON");
            Ground gurugramPickleball = findGround("cyberhub-pickleball-gurugram", "PICKLEBALL");
            Ground puneTennis = findGround("deccan-ace-tennis-pune", "TENNIS");
            Ground chennaiBasketball = findGround("marina-hoop-complex-chennai", "BASKETBALL");

            LocalDate today = LocalDate.now(IST);
            LocalDate d1 = today.plusDays(1);
            LocalDate d2 = today.plusDays(2);
            LocalDate d3 = today.plusDays(3);
            LocalDate d4 = today.plusDays(4);

            // 1. Confirmed online player bookings -> 4 Open Games + 1 Ready-to-Host booking
            if (!openGamesAlreadySeeded) {
            if (mumbaiCricket != null) {
                BookingDetails b1 = createOnlineConfirmedBooking(
                        mumbaiCricket, arjun, d1, 18, "GF-SHW101", "Team warm-up before corporate league");
                OpenGameDetailResponse og1 = createOpenGameSafe(
                        b1.getId(), arjun.getId(),
                        "Evening 6v6 Box Cricket Match",
                        "Friendly high-energy 6v6 box cricket under the floodlights. Soft leather-feel tennis balls provided at turf.",
                        SkillLevel.INTERMEDIATE, 12, 4, 15000, true);
                if (og1 != null) {
                    joinSafe(og1.getGame().getGameId(), kabir.getId(), 2, "Bringing 1 bowler with me!");
                    joinSafe(og1.getGame().getGameId(), priya.getId(), 1, "Can keep wickets or bat top order");
                }
            }

            if (mumbaiFootball != null) {
                BookingDetails b2 = createOnlineConfirmedBooking(
                        mumbaiFootball, kabir, d1, 20, "GF-SHW102", "Night turf match with bibs & spare balls");
                OpenGameDetailResponse og2 = createOpenGameSafe(
                        b2.getId(), kabir.getId(),
                        "Floodlit 6v6 Football Friendly",
                        "Balanced 6v6 turf kickabout. Turf shoes/flats recommended. Bibs and water cooler ready on pitch.",
                        SkillLevel.ALL_LEVELS, 12, 5, 18000, false);
                if (og2 != null) {
                    // Request from Priya pending host approval so Owner/Host approval workflow is immediately visible
                    joinSafe(og2.getGame().getGameId(), priya.getId(), 2, "2 midfielders looking for an evening game");
                }
            }

            if (hyderabadBadminton != null) {
                BookingDetails b3 = createOnlineConfirmedBooking(
                        hyderabadBadminton, priya, d2, 19, "GF-SHW103", "Doubles session on Court 1");
                createOpenGameSafe(
                        b3.getId(), priya.getId(),
                        "Competitive Doubles Rotation — Court 1",
                        "Looking for 2 intermediate/competitive players for fast-paced 21-point doubles games. Feather shuttles shared.",
                        SkillLevel.COMPETITIVE, 4, 2, 20000, true);
            }

            if (gurugramPickleball != null) {
                BookingDetails b4 = createOnlineConfirmedBooking(
                        gurugramPickleball, siddharth, d3, 18, "GF-SHW104", "Evening pickleball mixer");
                createOpenGameSafe(
                        b4.getId(), siddharth.getId(),
                        "Social Pickleball Mixer & Rotations",
                        "First-timers and casual players welcome! Spare composite paddles and balls available at reception.",
                        SkillLevel.BEGINNER, 4, 2, 15000, true);
            }

            // Booking ready for Arjun (player@grydfynd.in) to turn into an Open Game right away
            if (puneTennis != null) {
                createOnlineConfirmedBooking(
                        puneTennis, arjun, d2, 17, "GF-SHW105", "Evening singles/doubles hardcourt slot");
            }

            // 2. Staff POS Walk-in (fully paid CASH) & Phone (partially paid UPI_OFFLINE) bookings
            if (mumbaiCricket != null) {
                seedAssistedBooking(
                        tenantId, mumbaiCricket, staff.getId(),
                        BookingSource.WALK_IN, d1, 10,
                        "Vikram Desai", "+919820998877", "vikram.desai@example.in",
                        PaymentMethod.CASH, true,
                        "Regular corporate walk-in group", "pos-seed-walkin-1");
            }
            if (hyderabadBadminton != null) {
                seedAssistedBooking(
                        tenantId, hyderabadBadminton, staff.getId(),
                        BookingSource.PHONE, d1, 11,
                        "Neha Kapoor", "+919811445566", null,
                        PaymentMethod.UPI_OFFLINE, false,
                        "Phone booking — advance received via UPI, collect balance on arrival", "pos-seed-phone-1");
            }

            // 3. Maintenance block visible on Owner Calendar & Slot Search
            if (mumbaiFootball != null) {
                try {
                    CreateMaintenanceBlockRequest maint = new CreateMaintenanceBlockRequest();
                    maint.setStartTime(d2.atTime(14, 0).atZone(IST).toInstant());
                    maint.setEndTime(d2.atTime(16, 0).atZone(IST).toInstant());
                    maint.setReason("Scheduled turf infill brushing & floodlight calibration");
                    maint.setNotes("Ground crew resurfacing before weekend evening matches.");
                    maintenanceService.createMaintenanceBlock(owner.getId(), mumbaiFootball.getId(), maint);
                } catch (Exception ex) {
                    log.warn("Showcase maintenance seed warning: {}", ex.getMessage());
                }
            }
            }

            // 4. Cancelled booking & refund record for Arjun so My Bookings & Owner Refunds have rich initial data
            if (chennaiBasketball != null && bookingDetailsRepository.findByBookingReference("GF-SHW106").isEmpty()) {
                BookingDetails b6 = createOnlineConfirmedBooking(
                        chennaiBasketball, arjun, d4, 17, "GF-SHW106", "Weekend hoop session");
                try {
                    cancellationService.cancelBooking(
                            b6.getId(), arjun.getId(),
                            "Schedule shifted to next weekend");
                } catch (Exception ex) {
                    log.warn("Showcase cancellation seed warning: {}", ex.getMessage());
                }
            }

            log.info("DevShowcaseDataSeeder completed successfully (4 Open Games, sample bookings, maintenance, staff POS data seeded)");
        } catch (Exception ex) {
            log.warn("DevShowcaseDataSeeder encountered non-fatal issue: {}", ex.getMessage());
        }
    }

    private User ensureShowcaseUsersAndStaff() {
        ensureUser("player@grydfynd.in", "Arjun Mehta", "Player@123", "+919820411220", "CUSTOMER");
        ensureUser("kabir@grydfynd.in", "Kabir Nair", "Player@123", "+919820411221", "CUSTOMER");
        ensureUser("priya@grydfynd.in", "Priya Kulkarni", "Player@123", "+919849055612", "CUSTOMER");
        ensureUser("siddharth@grydfynd.in", "Siddharth Rao", "Player@123", "+919822033814", "CUSTOMER");
        UUID staffId = ensureUser("staff@grydfynd.in", "Ramesh Yadav", "Staff@123", "+919819223344", "GROUND_STAFF");

        UUID tenantId = findShowcaseTenantId();
        if (tenantId != null && staffId != null) {
            jdbc.update("""
                    INSERT INTO tenant_memberships (id, tenant_id, user_id, role, membership_status, can_collect_offline_payments, created_at, updated_at)
                    VALUES (uuid_generate_v4(), :tenantId, :userId, 'GROUND_STAFF', 'ACTIVE', TRUE, now(), now())
                    ON CONFLICT (tenant_id, user_id) DO NOTHING
                    """, new MapSqlParameterSource().addValue("tenantId", tenantId).addValue("userId", staffId));
        }

        return userRepository.findByEmailActive("demo-partner@grydfynd.in").orElse(null);
    }

    private UUID ensureUser(String email, String fullName, String rawPassword, String phone, String role) {
        List<Map<String, Object>> found = jdbc.queryForList(
                "SELECT id FROM users WHERE LOWER(email) = LOWER(:email)",
                new MapSqlParameterSource("email", email));
        UUID userId;
        if (found.isEmpty()) {
            userId = UUID.randomUUID();
            jdbc.update("""
                    INSERT INTO users (id, email, full_name, password_hash, phone, email_verified, phone_verified, account_status, created_at, updated_at)
                    VALUES (:id, :email, :name, :hash, :phone, TRUE, TRUE, 'ACTIVE', now(), now())
                    """, new MapSqlParameterSource()
                    .addValue("id", userId)
                    .addValue("email", email)
                    .addValue("name", fullName)
                    .addValue("hash", passwordEncoder.encode(rawPassword))
                    .addValue("phone", phone));
        } else {
            userId = (UUID) found.get(0).get("id");
        }

        jdbc.update("""
                INSERT INTO user_global_roles (user_id, role)
                VALUES (:uid, :role)
                ON CONFLICT DO NOTHING
                """, new MapSqlParameterSource().addValue("uid", userId).addValue("role", role));
        return userId;
    }

    private UUID findShowcaseTenantId() {
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT id FROM tenants WHERE business_name = 'GrydFynd Showcase Arenas' AND deleted_at IS NULL LIMIT 1",
                new MapSqlParameterSource());
        return rows.isEmpty() ? null : (UUID) rows.get(0).get("id");
    }

    private Ground findGround(String venueSlug, String sportCode) {
        List<Map<String, Object>> rows = jdbc.queryForList("""
                SELECT g.id
                FROM grounds g
                JOIN venues v ON v.id = g.venue_id
                JOIN sports s ON s.id = g.sport_id
                WHERE v.slug = :slug
                  AND s.code = :sportCode
                  AND g.deleted_at IS NULL
                  AND v.deleted_at IS NULL
                ORDER BY g.created_at ASC
                LIMIT 1
                """, new MapSqlParameterSource().addValue("slug", venueSlug).addValue("sportCode", sportCode));
        if (rows.isEmpty()) {
            return null;
        }
        return groundRepository.findByIdActive((UUID) rows.get(0).get("id")).orElse(null);
    }

    private BookingDetails createOnlineConfirmedBooking(
            Ground ground, User customer, LocalDate date, int startHour, String ref, String notes) {
        BookingDetails existing = bookingDetailsRepository.findByBookingReference(ref).orElse(null);
        if (existing != null) {
            return existing;
        }
        return txTemplate.execute(status -> {
            Instant start = date.atTime(LocalTime.of(startHour, 0)).atZone(IST).toInstant();
            Instant end = start.plusSeconds(ground.getSlotDurationMinutes() * 60L);

            BookingDetails booking = acquisitionService.acquireConfirmedReservation(
                    new ReservationAcquisitionService.ConfirmedAcquisitionParams(
                            ground,
                            start,
                            end,
                            BookingSource.CUSTOMER_APP,
                            customer,
                            customer.getFullName(),
                            customer.getPhone(),
                            customer.getEmail(),
                            customer,
                            notes,
                            null,
                            null,
                            null,
                            "seed-" + ref
                    )
            );
            booking.setBookingReference(ref);
            booking.setPaymentOutcome(BookingPaymentOutcome.CAPTURED);
            booking = bookingDetailsRepository.save(booking);

            PaymentRecord pr = new PaymentRecord();
            pr.setBooking(booking);
            pr.setTenant(booking.getTenant());
            pr.setAmountPaise(booking.getPriceSnapshotPaise());
            pr.setCurrency("INR");
            pr.setPaymentMethod(PaymentMethod.SIMULATED_GATEWAY);
            pr.setVerificationType(PaymentVerificationType.SIMULATED_DEV);
            pr.setPaymentRecordStatus(PaymentRecordStatus.RECORDED);
            pr.setGatewayName("RAZORPAY");
            pr.setGatewayOrderId("order_dev_" + ref);
            pr.setGatewayPaymentId("pay_dev_" + ref);
            pr.setGatewayMethod("upi");
            pr.setCapturedAt(Instant.now());
            pr.setNotes("Online UPI checkout");
            pr.setIdempotencyKey("pay-seed-" + ref);
            pr.setCorrelationId("corr-seed-" + ref);
            pr = paymentRecordRepository.save(pr);

            financialPostingService.enqueueForCapturedPayment(pr, false);
            return booking;
        });
    }

    private void seedAssistedBooking(
            UUID tenantId, Ground ground, UUID actorUserId,
            BookingSource source, LocalDate date, int startHour,
            String customerName, String customerPhone, String customerEmail,
            PaymentMethod method, boolean fullPayment,
            String notes, String idempotencyKey) {
        try {
            Instant start = date.atTime(LocalTime.of(startHour, 0)).atZone(IST).toInstant();
            Instant end = start.plusSeconds(ground.getSlotDurationMinutes() * 60L);
            CreateAssistedBookingRequest req = new CreateAssistedBookingRequest();
            req.setGroundId(ground.getId());
            req.setStartTime(start);
            req.setEndTime(end);
            req.setSource(source);
            req.setNotes(notes);

            CreateAssistedBookingRequest.CustomerInput cust = new CreateAssistedBookingRequest.CustomerInput();
            cust.setName(customerName);
            cust.setPhone(customerPhone);
            cust.setEmail(customerEmail);
            req.setCustomer(cust);

            com.grydfynd.pos.dto.BookingPriceQuoteRequest quoteReq =
                    new com.grydfynd.pos.dto.BookingPriceQuoteRequest();
            quoteReq.setGroundId(ground.getId());
            quoteReq.setStartTime(start);
            quoteReq.setEndTime(end);
            quoteReq.setSource(source);
            var quote = assistedBookingService.getQuote(tenantId, actorUserId, quoteReq);
            int payAmount = fullPayment ? quote.getTotalPricePaise() : Math.min(50000, quote.getTotalPricePaise() / 2);
            if (payAmount > 0) {
                CreateAssistedBookingRequest.InitialPaymentInput initPay =
                        new CreateAssistedBookingRequest.InitialPaymentInput();
                initPay.setMethod(method);
                initPay.setAmountPaise(payAmount);
                initPay.setExternalTransactionRef(method == PaymentMethod.UPI_OFFLINE ? "UPI408912340" : null);
                initPay.setNotes(fullPayment ? "Settled in full at desk" : "Advance deposit");
                req.setInitialPayment(initPay);
            }
            assistedBookingService.createAssistedBooking(tenantId, actorUserId, req, idempotencyKey);
        } catch (Exception ex) {
            log.warn("Showcase assisted booking seed warning ({}): {}", idempotencyKey, ex.getMessage());
        }
    }

    private OpenGameDetailResponse createOpenGameSafe(
            UUID bookingId, UUID hostUserId, String title, String description,
            SkillLevel skillLevel, int totalSpots, int hostGroupSize,
            int costSharePaise, boolean autoApprove) {
        try {
            CreateOpenGameRequest req = new CreateOpenGameRequest();
            req.setBookingId(bookingId);
            req.setTitle(title);
            req.setDescription(description);
            req.setSkillLevel(skillLevel);
            req.setTotalSpots(totalSpots);
            req.setHostGroupSize(hostGroupSize);
            req.setCostSharePaise(costSharePaise);
            req.setAutoApprove(autoApprove);
            return openGameService.createOpenGame(req, hostUserId);
        } catch (Exception ex) {
            log.warn("Showcase Open Game seed warning ({}): {}", title, ex.getMessage());
            return null;
        }
    }

    private void joinSafe(UUID gameId, UUID userId, int groupSize, String note) {
        try {
            JoinOpenGameRequest req = new JoinOpenGameRequest();
            req.setGroupSize(groupSize);
            req.setNote(note);
            openGameService.joinOpenGame(gameId, req, userId);
        } catch (Exception ex) {
            log.warn("Showcase Open Game join warning: {}", ex.getMessage());
        }
    }
}
