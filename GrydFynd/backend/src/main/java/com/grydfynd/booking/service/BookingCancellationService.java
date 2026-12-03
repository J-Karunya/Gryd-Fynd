package com.grydfynd.booking.service;

import com.grydfynd.auth.entity.User;
import com.grydfynd.auth.repository.UserRepository;
import com.grydfynd.booking.entity.BookingDetails;
import com.grydfynd.booking.entity.ReservationAuditEvent;
import com.grydfynd.booking.enums.ActorType;
import com.grydfynd.booking.exception.InvalidBookingStateException;
import com.grydfynd.booking.repository.BookingDetailsRepository;
import com.grydfynd.booking.repository.ReservationAuditEventRepository;
import com.grydfynd.calendar.realtime.CalendarChangeType;
import com.grydfynd.calendar.realtime.CalendarChangedEvent;
import com.grydfynd.common.exception.ResourceNotFoundException;
import org.springframework.context.ApplicationEventPublisher;
import com.grydfynd.inventory.entity.InventoryReservation;
import com.grydfynd.inventory.enums.ReservationStatus;
import com.grydfynd.inventory.repository.InventoryReservationRepository;
import com.grydfynd.payment.enums.PaymentAttemptStatus;
import com.grydfynd.payment.repository.PaymentAttemptRepository;
import com.grydfynd.payment.repository.PaymentRecordRepository;
import com.grydfynd.tenant.service.TenantAccessService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

/**
 * Handles booking cancellation across all channels (customer self-service and owner/manager operations).
 * HELD and CONFIRMED bookings can be cancelled; EXPIRED, MAINTENANCE, and already-CANCELLED cannot.
 */
@Service
public class BookingCancellationService {

    private static final Logger log = LoggerFactory.getLogger(BookingCancellationService.class);

    private final InventoryReservationRepository reservationRepository;
    private final BookingDetailsRepository bookingDetailsRepository;
    private final PaymentRecordRepository paymentRecordRepository;
    private final PaymentAttemptRepository paymentAttemptRepository;
    private final ReservationAuditEventRepository auditRepository;
    private final UserRepository userRepository;
    private final TenantAccessService tenantAccessService;
    private final ApplicationEventPublisher eventPublisher;

    public BookingCancellationService(
            InventoryReservationRepository reservationRepository,
            BookingDetailsRepository bookingDetailsRepository,
            PaymentRecordRepository paymentRecordRepository,
            PaymentAttemptRepository paymentAttemptRepository,
            ReservationAuditEventRepository auditRepository,
            UserRepository userRepository,
            TenantAccessService tenantAccessService,
            ApplicationEventPublisher eventPublisher) {
        this.reservationRepository = reservationRepository;
        this.bookingDetailsRepository = bookingDetailsRepository;
        this.paymentRecordRepository = paymentRecordRepository;
        this.paymentAttemptRepository = paymentAttemptRepository;
        this.auditRepository = auditRepository;
        this.userRepository = userRepository;
        this.tenantAccessService = tenantAccessService;
        this.eventPublisher = eventPublisher;
    }

    /**
     * Customer-initiated cancellation.
     */
    @Transactional
    public BookingDetails cancelBooking(UUID bookingId, UUID actorUserId, String reason) {
        BookingDetails booking = bookingDetailsRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found: " + bookingId));

        if (booking.getCustomer() == null || !booking.getCustomer().getId().equals(actorUserId)) {
            throw new SecurityException("Access denied: This booking does not belong to you.");
        }

        InventoryReservation reservation = reservationRepository.findByIdForUpdate(booking.getReservation().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Reservation not found"));

        User actorUser = userRepository.getReferenceById(actorUserId);
        return performCancellation(booking, reservation, actorUser, reason, null, "Customer-initiated cancellation");
    }

    /**
     * Owner/Manager-initiated cancellation from the Unified Calendar.
     * Reuses the same authoritative lifecycle transition without creating a second cancellation path.
     */
    @Transactional
    public BookingDetails cancelReservationByTenantActor(
            UUID tenantId, UUID reservationId, UUID actorUserId, String reason, String operationalNotes) {

        TenantAccessService.AccessContext access =
                tenantAccessService.requireOperationalMutationAccess(actorUserId, tenantId);

        InventoryReservation reservation = reservationRepository.findByIdForUpdate(reservationId)
                .orElseThrow(() -> new ResourceNotFoundException("Reservation not found: " + reservationId));

        if (!reservation.getTenant().getId().equals(tenantId)) {
            throw new AccessDeniedException("Access denied: Reservation does not belong to this tenant.");
        }

        if (reservation.getReservationStatus() == ReservationStatus.MAINTENANCE) {
            throw new InvalidBookingStateException(
                    "Maintenance blocks cannot be cancelled via booking cancellation. Release the maintenance block instead.");
        }

        BookingDetails booking = bookingDetailsRepository.findByReservationId(reservationId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking details not found for reservation: " + reservationId));

        return performCancellation(booking, reservation, access.user(), reason, operationalNotes, "Owner-initiated cancellation");
    }

    private BookingDetails performCancellation(
            BookingDetails booking,
            InventoryReservation reservation,
            User actorUser,
            String reason,
            String operationalNotes,
            String defaultAuditReason) {

        // Consistent lock ordering: inventory_reservations first, then booking_details
        BookingDetails lockedBooking = bookingDetailsRepository.findByIdForUpdate(booking.getId())
                .orElse(booking);

        ReservationStatus currentStatus = reservation.getReservationStatus();

        if (currentStatus == ReservationStatus.CANCELLED) {
            throw new InvalidBookingStateException("Booking is already cancelled.");
        }
        if (currentStatus == ReservationStatus.EXPIRED) {
            throw new InvalidBookingStateException("Booking hold has expired and cannot be cancelled.");
        }
        if (currentStatus != ReservationStatus.HELD
                && currentStatus != ReservationStatus.PAYMENT_PENDING
                && currentStatus != ReservationStatus.CONFIRMED) {
            throw new InvalidBookingStateException(
                    "Cannot cancel booking in state: " + currentStatus);
        }

        int recordedPaymentsPaise = paymentRecordRepository.sumRecordedAmountByBookingId(lockedBooking.getId());
        if (recordedPaymentsPaise > 0) {
            throw new InvalidBookingStateException(
                    "Cannot cancel booking with recorded payments (₹" + (recordedPaymentsPaise / 100)
                    + " received). Refund and payment reversal workflows are scheduled for Milestone 9.");
        }

        Instant now = Instant.now();

        // Transition to CANCELLED (non-blocking — releases the GiST slot)
        reservation.setReservationStatus(ReservationStatus.CANCELLED);
        reservation.setExpiresAt(null);
        reservation.setPaymentDeadlineAt(null);
        if (operationalNotes != null && !operationalNotes.isBlank()) {
            String trimmedNotes = operationalNotes.trim();
            reservation.setNotes(trimmedNotes);
        }
        reservation.setUpdatedAt(now);
        reservationRepository.save(reservation);

        paymentAttemptRepository.findAllByBookingIdOrderByCreatedAtDesc(lockedBooking.getId())
                .stream()
                .filter(pa -> !pa.getStatus().isTerminal())
                .forEach(pa -> {
                    pa.setStatus(PaymentAttemptStatus.CANCELLED);
                    pa.setNextRecoveryAt(null);
                    pa.setUpdatedAt(now);
                    paymentAttemptRepository.save(pa);
                });

        // Update booking details (note: no refund flag/status is fabricated; M9 handles refunds)
        String cleanReason = (reason != null && !reason.isBlank()) ? reason.trim() : null;
        booking.setCancelledAt(now);
        booking.setCancellationReason(cleanReason);
        booking.setUpdatedAt(now);
        BookingDetails saved = bookingDetailsRepository.save(booking);

        // Immutable audit trail
        ReservationAuditEvent event = new ReservationAuditEvent();
        event.setReservation(reservation);
        event.setPreviousStatus(currentStatus.name());
        event.setNewStatus(ReservationStatus.CANCELLED.name());
        event.setActorUser(actorUser);
        event.setActorType(ActorType.USER);
        String auditReason = cleanReason != null ? cleanReason : defaultAuditReason;
        if (operationalNotes != null && !operationalNotes.isBlank()) {
            auditReason = auditReason + " | Notes: " + operationalNotes.trim();
        }
        event.setReason(auditReason);
        auditRepository.save(event);

        CalendarChangeType changeType = (currentStatus == ReservationStatus.HELD
                || currentStatus == ReservationStatus.PAYMENT_PENDING)
                ? CalendarChangeType.HOLD_CANCELLED
                : CalendarChangeType.BOOKING_CANCELLED;
        eventPublisher.publishEvent(CalendarChangedEvent.forReservation(
                changeType,
                reservation.getTenant().getId(),
                reservation.getGround().getVenue().getId(),
                reservation.getGround().getId(),
                reservation.getId(),
                reservation.getStartTime(),
                reservation.getEndTime()
        ));

        log.info("Booking cancelled [bookingId={}, reservationId={}, previousStatus={}, actorUserId={}]",
                booking.getId(), reservation.getId(), currentStatus, actorUser != null ? actorUser.getId() : null);

        return saved;
    }
}
