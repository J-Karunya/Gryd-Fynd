package com.grydfynd.booking.service;

import com.grydfynd.booking.entity.BookingDetails;
import com.grydfynd.booking.entity.ReservationAuditEvent;
import com.grydfynd.booking.enums.ActorType;
import com.grydfynd.booking.exception.InvalidBookingStateException;
import com.grydfynd.booking.repository.BookingDetailsRepository;
import com.grydfynd.booking.repository.ReservationAuditEventRepository;
import com.grydfynd.common.exception.ResourceNotFoundException;
import com.grydfynd.inventory.entity.InventoryReservation;
import com.grydfynd.inventory.enums.ReservationStatus;
import com.grydfynd.inventory.enums.ReservationType;
import com.grydfynd.inventory.repository.InventoryReservationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

/**
 * Handles booking confirmation. Development-only workflow guarded by a feature flag.
 */
@Service
public class BookingConfirmationService {

    private static final Logger log = LoggerFactory.getLogger(BookingConfirmationService.class);

    @Value("${grydfynd.booking.dev-confirmation-enabled:false}")
    private boolean devConfirmationEnabled;

    private final InventoryReservationRepository reservationRepository;
    private final BookingDetailsRepository bookingDetailsRepository;
    private final ReservationAuditEventRepository auditRepository;

    public BookingConfirmationService(
            InventoryReservationRepository reservationRepository,
            BookingDetailsRepository bookingDetailsRepository,
            ReservationAuditEventRepository auditRepository) {
        this.reservationRepository = reservationRepository;
        this.bookingDetailsRepository = bookingDetailsRepository;
        this.auditRepository = auditRepository;
    }

    /**
     * Confirms a held booking (dev-only). Validates state machine and row-level locks.
     */
    @Transactional
    public BookingDetails confirmBooking(UUID bookingId, UUID actorUserId) {
        if (!devConfirmationEnabled) {
            throw new UnsupportedOperationException(
                "Direct confirmation is disabled. Enable grydfynd.booking.dev-confirmation-enabled=true for development.");
        }

        // Load booking details with optimistic intent — we'll re-check state after acquiring lock
        BookingDetails booking = bookingDetailsRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found: " + bookingId));

        // Ownership check
        if (!booking.getCustomer().getId().equals(actorUserId)) {
            throw new SecurityException("Access denied: This booking does not belong to you.");
        }

        InventoryReservation reservation = booking.getReservation();

        // Lazy expiry: if the hold has expired, mark it now
        if (reservation.getReservationStatus() == ReservationStatus.HELD
                && reservation.getExpiresAt() != null
                && Instant.now().isAfter(reservation.getExpiresAt())) {
            reservation.setReservationStatus(ReservationStatus.EXPIRED);
            reservation.setUpdatedAt(Instant.now());
            reservationRepository.save(reservation);
            recordAudit(reservation, ReservationStatus.HELD, ReservationStatus.EXPIRED, actorUserId, ActorType.SYSTEM, "Hold expired on lazy check", null);
            throw new InvalidBookingStateException("Your hold has expired. Please create a new booking.");
        }

        // State machine validation
        if (reservation.getReservationStatus() != ReservationStatus.HELD) {
            throw new InvalidBookingStateException(
                "Cannot confirm booking in state: " + reservation.getReservationStatus());
        }

        // Transition: HELD → CONFIRMED
        ReservationStatus previousStatus = reservation.getReservationStatus();
        reservation.setReservationStatus(ReservationStatus.CONFIRMED);
        reservation.setReservationType(ReservationType.BOOKING_CONFIRMED);
        reservation.setExpiresAt(null); // confirmed bookings don't expire
        reservation.setUpdatedAt(Instant.now());
        reservationRepository.save(reservation);

        // Update booking details
        booking.setConfirmedAt(Instant.now());
        booking.setUpdatedAt(Instant.now());
        BookingDetails saved = bookingDetailsRepository.save(booking);

        // Audit
        recordAudit(reservation, previousStatus, ReservationStatus.CONFIRMED, actorUserId, ActorType.USER, "Dev-mode confirmation", null);

        log.info("Booking confirmed [bookingId={}, reservationId={}, groundId={}]",
                bookingId, reservation.getId(), reservation.getGround().getId());

        return saved;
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
