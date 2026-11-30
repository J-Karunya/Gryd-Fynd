package com.grydfynd.booking.service;

import com.grydfynd.booking.dto.CreateHoldRequest;
import com.grydfynd.booking.entity.BookingDetails;
import com.grydfynd.booking.entity.IdempotencyRecord;
import com.grydfynd.booking.entity.ReservationAuditEvent;
import com.grydfynd.booking.enums.ActorType;
import com.grydfynd.booking.enums.BookingSource;
import com.grydfynd.booking.exception.IdempotencyConflictException;
import com.grydfynd.booking.exception.SlotUnavailableException;
import com.grydfynd.booking.repository.BookingDetailsRepository;
import com.grydfynd.booking.repository.IdempotencyRecordRepository;
import com.grydfynd.booking.repository.ReservationAuditEventRepository;
import com.grydfynd.common.exception.ResourceNotFoundException;
import com.grydfynd.inventory.entity.InventoryReservation;
import com.grydfynd.inventory.enums.ReservationStatus;
import com.grydfynd.inventory.enums.ReservationType;
import com.grydfynd.inventory.repository.InventoryReservationRepository;
import com.grydfynd.inventory.service.PricingCalculationService;
import com.grydfynd.auth.entity.User;
import com.grydfynd.auth.repository.UserRepository;
import com.grydfynd.venue.entity.Ground;
import com.grydfynd.venue.entity.PricingRule;
import com.grydfynd.venue.enums.GroundStatus;
import com.grydfynd.venue.enums.VenueStatus;
import com.grydfynd.venue.repository.GroundRepository;
import com.grydfynd.venue.repository.PricingRuleRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.List;
import java.util.Optional;
import java.util.Random;
import java.util.UUID;

/**
 * Creates booking holds. The GiST exclusion constraint is the FINAL concurrency
 * guard — concurrent requests for the same slot race to INSERT; exactly one wins
 * and the rest receive DataIntegrityViolationException → HTTP 409.
 */
@Service
public class BookingHoldService {

    private static final Logger log = LoggerFactory.getLogger(BookingHoldService.class);
    private static final String OPERATION = "BOOKING_HOLD";

    @Value("${grydfynd.booking.hold-duration-minutes:10}")
    private int holdDurationMinutes;

    private final InventoryReservationRepository reservationRepository;
    private final BookingDetailsRepository bookingDetailsRepository;
    private final ReservationAuditEventRepository auditRepository;
    private final IdempotencyService idempotencyService;
    private final IdempotencyRecordRepository idempotencyRecordRepository;
    private final GroundRepository groundRepository;
    private final PricingRuleRepository pricingRuleRepository;
    private final PricingCalculationService pricingService;
    private final UserRepository userRepository;

    public BookingHoldService(
            InventoryReservationRepository reservationRepository,
            BookingDetailsRepository bookingDetailsRepository,
            ReservationAuditEventRepository auditRepository,
            IdempotencyService idempotencyService,
            IdempotencyRecordRepository idempotencyRecordRepository,
            GroundRepository groundRepository,
            PricingRuleRepository pricingRuleRepository,
            PricingCalculationService pricingService,
            UserRepository userRepository) {
        this.reservationRepository = reservationRepository;
        this.bookingDetailsRepository = bookingDetailsRepository;
        this.auditRepository = auditRepository;
        this.idempotencyService = idempotencyService;
        this.idempotencyRecordRepository = idempotencyRecordRepository;
        this.groundRepository = groundRepository;
        this.pricingRuleRepository = pricingRuleRepository;
        this.pricingService = pricingService;
        this.userRepository = userRepository;
    }

    /**
     * Creates a new booking hold or replays an existing one using idempotency.
     *
     * @param request          Hold parameters (groundId, startTime, endTime)
     * @param actorUserId      Authenticated user ID
     * @param idempotencyKey   Client-provided idempotency key (from header)
     * @return The BookingDetails record
     * @throws SlotUnavailableException      if GiST constraint fires
     * @throws IdempotencyConflictException  if key reused with different body
     */
    @Transactional
    public BookingDetails createHold(CreateHoldRequest request, UUID actorUserId, String idempotencyKey) {

        // ── 1. Build request fingerprint ───────────────────────────────────
        String rawFingerprint = actorUserId + "|" + request.getGroundId() + "|"
                + request.getStartTime() + "|" + request.getEndTime();
        String fingerprint = idempotencyService.fingerprint(rawFingerprint);

        // ── 2. Idempotency check ───────────────────────────────────────────
        Optional<IdempotencyRecord> existing =
                idempotencyService.findExisting(actorUserId, OPERATION, idempotencyKey);

        if (existing.isPresent()) {
            IdempotencyRecord record = existing.get();
            idempotencyService.validateFingerprint(record, fingerprint);

            // Replay: return the original booking
            if (record.getResultResourceId() != null) {
                return bookingDetailsRepository.findById(record.getResultResourceId())
                        .orElseThrow(() -> new ResourceNotFoundException("Idempotent booking not found"));
            }
        }

        // ── 3. Load & validate entities ────────────────────────────────────
        User user = userRepository.findById(actorUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Ground ground = groundRepository.findByIdActive(request.getGroundId())
                .orElseThrow(() -> new ResourceNotFoundException("Ground not found or inactive"));

        if (ground.getGroundStatus() != GroundStatus.ACTIVE) {
            throw new IllegalStateException("Ground is not available for booking (status: " + ground.getGroundStatus() + ")");
        }
        if (ground.getVenue().getVenueStatus() != VenueStatus.ACTIVE) {
            throw new IllegalStateException("Venue is not active");
        }

        // ── 4. Validate time interval ──────────────────────────────────────
        Instant start = request.getStartTime();
        Instant end = request.getEndTime();

        if (!start.isBefore(end)) {
            throw new IllegalArgumentException("startTime must be before endTime");
        }
        if (start.isBefore(Instant.now())) {
            throw new IllegalArgumentException("Cannot book a slot in the past");
        }

        long durationMinutes = java.time.Duration.between(start, end).toMinutes();
        if (durationMinutes != ground.getSlotDurationMinutes()) {
            throw new IllegalArgumentException(
                "Slot duration must be exactly " + ground.getSlotDurationMinutes() + " minutes");
        }

        // ── 5. Lazy expiry: expire any stale HELD reservations on this ground ──
        List<ReservationStatus> heldStatus = List.of(ReservationStatus.HELD);
        List<InventoryReservation> staleHolds = reservationRepository
                .findBlockingReservations(ground.getId(), heldStatus, start, end)
                .stream()
                .filter(r -> r.getExpiresAt() != null && Instant.now().isAfter(r.getExpiresAt()))
                .toList();

        for (InventoryReservation stale : staleHolds) {
            stale.setReservationStatus(ReservationStatus.EXPIRED);
            stale.setUpdatedAt(Instant.now());
            reservationRepository.save(stale);
            recordAudit(stale, ReservationStatus.HELD, ReservationStatus.EXPIRED, null, ActorType.SYSTEM, "Lazy expiry during hold creation", null);
        }

        // ── 6. Calculate price (server-authoritative) ──────────────────────
        String timezone = ground.getVenue().getTimezone();
        ZonedDateTime slotStartLocal = ZonedDateTime.ofInstant(start, ZoneId.of(timezone));

        List<PricingRule> rules = pricingRuleRepository.findAllActiveByGroundId(ground.getId());
        Optional<Integer> priceOpt = pricingService.calculatePrice(rules, slotStartLocal);

        if (priceOpt.isEmpty()) {
            throw new IllegalStateException(
                "No pricing rule configured for this slot. Please contact the venue.");
        }
        int pricePaise = priceOpt.get();

        // ── 7. INSERT reservation — GiST exclusion constraint is the guard ──
        InventoryReservation reservation = new InventoryReservation();
        reservation.setTenant(ground.getTenant());
        reservation.setGround(ground);
        reservation.setStartTime(start);
        reservation.setEndTime(end);
        reservation.setReservationType(ReservationType.BOOKING_HOLD);
        reservation.setReservationStatus(ReservationStatus.HELD);
        reservation.setExpiresAt(Instant.now().plusSeconds(holdDurationMinutes * 60L));
        reservation.setCreatedBy(user);

        try {
            reservation = reservationRepository.save(reservation);
            reservationRepository.flush(); // force constraint check immediately
        } catch (DataIntegrityViolationException ex) {
            log.warn("GiST exclusion fired for groundId={} [{} → {}]: {}",
                    ground.getId(), start, end, ex.getMessage());
            throw new SlotUnavailableException(
                "This slot is no longer available. Please choose a different time.");
        }

        // ── 8. Create booking details ──────────────────────────────────────
        BookingDetails booking = new BookingDetails();
        booking.setReservation(reservation);
        booking.setTenant(ground.getTenant());
        booking.setCustomer(user);
        booking.setBookingReference(generateBookingReference());
        booking.setBookingSource(BookingSource.CUSTOMER_APP);
        booking.setCurrency("INR");
        booking.setPriceSnapshotPaise(pricePaise);
        // Store matched pricing rule reference if available
        // (we re-derive it for audit but don't re-select here to keep it simple)
        BookingDetails savedBooking = bookingDetailsRepository.save(booking);

        // ── 9. Record audit event ──────────────────────────────────────────
        recordAudit(reservation, null, ReservationStatus.HELD, actorUserId, ActorType.USER, "Booking hold created", idempotencyKey);

        // ── 10. Persist idempotency record ─────────────────────────────────
        User userRef = user;
        IdempotencyRecord idempotencyRecord = new IdempotencyRecord();
        idempotencyRecord.setUser(userRef);
        idempotencyRecord.setOperation(OPERATION);
        idempotencyRecord.setIdempotencyKey(idempotencyKey);
        idempotencyRecord.setRequestFingerprint(fingerprint);
        idempotencyRecord.setResultResourceId(savedBooking.getId());
        idempotencyRecord.setResponseStatusCode(201);
        idempotencyRecord.setExpiresAt(Instant.now().plusSeconds(24 * 3600));
        idempotencyRecordRepository.save(idempotencyRecord);

        log.info("Hold created [bookingId={}, groundId={}, start={}, end={}, pricePaise={}]",
                savedBooking.getId(), ground.getId(), start, end, pricePaise);

        return savedBooking;
    }

    private String generateBookingReference() {
        // Format: GF-XXXXXXXX (8 uppercase alphanumeric chars)
        String chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
        Random rng = new Random();
        StringBuilder sb = new StringBuilder("GF-");
        for (int i = 0; i < 8; i++) {
            sb.append(chars.charAt(rng.nextInt(chars.length())));
        }
        return sb.toString();
    }

    private void recordAudit(InventoryReservation reservation,
                              ReservationStatus prev, ReservationStatus next,
                              UUID actorUserId, ActorType actorType,
                              String reason, String correlationId) {
        ReservationAuditEvent event = new ReservationAuditEvent();
        event.setReservation(reservation);
        event.setPreviousStatus(prev != null ? prev.name() : null);
        event.setNewStatus(next.name());
        event.setActorType(actorType);
        event.setReason(reason);
        event.setCorrelationId(correlationId);
        auditRepository.save(event);
    }
}
