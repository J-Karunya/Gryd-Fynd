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
import com.grydfynd.inventory.repository.InventoryReservationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

/**
 * Handles booking cancellation. HELD and CONFIRMED bookings can be cancelled.
 * EXPIRED and already-CANCELLED bookings cannot.
 */
@Service
public class BookingCancellationService {

    private static final Logger log = LoggerFactory.getLogger(BookingCancellationService.class);

    private final InventoryReservationRepository reservationRepository;
    private final BookingDetailsRepository bookingDetailsRepository;
    private final ReservationAuditEventRepository auditRepository;

    public BookingCancellationService(
            InventoryReservationRepository reservationRepository,
            BookingDetailsRepository bookingDetailsRepository,
            ReservationAuditEventRepository auditRepository) {
        this.reservationRepository = reservationRepository;
        this.bookingDetailsRepository = bookingDetailsRepository;
        this.auditRepository = auditRepository;
    }

    @Transactional
    public BookingDetails cancelBooking(UUID bookingId, UUID actorUserId, String reason) {
        BookingDetails booking = bookingDetailsRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found: " + bookingId));

        // Ownership check
        if (!booking.getCustomer().getId().equals(actorUserId)) {
            throw new SecurityException("Access denied: This booking does not belong to you.");
        }

        InventoryReservation reservation = booking.getReservation();
        ReservationStatus currentStatus = reservation.getReservationStatus();

        if (currentStatus == ReservationStatus.CANCELLED) {
            throw new InvalidBookingStateException("Booking is already cancelled.");
        }
        if (currentStatus == ReservationStatus.EXPIRED) {
            throw new InvalidBookingStateException("Booking hold has expired and cannot be cancelled.");
        }
        if (currentStatus != ReservationStatus.HELD && currentStatus != ReservationStatus.CONFIRMED) {
            throw new InvalidBookingStateException(
                "Cannot cancel booking in state: " + currentStatus);
        }

        // Transition to CANCELLED (non-blocking — releases the GiST slot)
        reservation.setReservationStatus(ReservationStatus.CANCELLED);
        reservation.setExpiresAt(null);
        reservation.setUpdatedAt(Instant.now());
        reservationRepository.save(reservation);

        // Update booking details
        Instant now = Instant.now();
        booking.setCancelledAt(now);
        booking.setCancellationReason(reason);
        booking.setUpdatedAt(now);
        BookingDetails saved = bookingDetailsRepository.save(booking);

        // Audit
        ReservationAuditEvent event = new ReservationAuditEvent();
        event.setReservation(reservation);
        event.setPreviousStatus(currentStatus.name());
        event.setNewStatus(ReservationStatus.CANCELLED.name());
        event.setActorType(ActorType.USER);
        event.setReason(reason != null ? reason : "Customer-initiated cancellation");
        auditRepository.save(event);

        log.info("Booking cancelled [bookingId={}, reservationId={}, previousStatus={}]",
                bookingId, reservation.getId(), currentStatus);

        return saved;
    }
}
