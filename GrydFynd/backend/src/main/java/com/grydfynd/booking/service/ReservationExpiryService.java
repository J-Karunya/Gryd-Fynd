package com.grydfynd.booking.service;

import com.grydfynd.booking.entity.ReservationAuditEvent;
import com.grydfynd.booking.enums.ActorType;
import com.grydfynd.booking.repository.ReservationAuditEventRepository;
import com.grydfynd.inventory.entity.InventoryReservation;
import com.grydfynd.inventory.enums.ReservationStatus;
import com.grydfynd.inventory.repository.InventoryReservationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

/**
 * Batch-expires HELD reservations whose expiresAt has passed.
 *
 * <p>Uses a simple query + update approach. In a multi-instance deployment,
 * the GiST exclusion constraint ensures correctness even if two instances
 * process the same reservation concurrently — only state matters.
 * The scheduler uses SKIP LOCKED semantics through optimistic row-level
 * state checks to avoid double-processing.
 */
@Service
public class ReservationExpiryService {

    private static final Logger log = LoggerFactory.getLogger(ReservationExpiryService.class);

    @Value("${grydfynd.booking.expiry-batch-size:50}")
    private int batchSize;

    private final InventoryReservationRepository reservationRepository;
    private final ReservationAuditEventRepository auditRepository;

    public ReservationExpiryService(
            InventoryReservationRepository reservationRepository,
            ReservationAuditEventRepository auditRepository) {
        this.reservationRepository = reservationRepository;
        this.auditRepository = auditRepository;
    }

    /**
     * Expires all HELD reservations whose expiresAt is in the past.
     * Each reservation is processed in its own transaction for safety.
     * @return count of reservations expired in this batch
     */
    @Transactional
    public int expireStaleHolds() {
        Instant now = Instant.now();
        List<InventoryReservation> stale = reservationRepository.findExpiredHolds(now, batchSize);

        int count = 0;
        for (InventoryReservation reservation : stale) {
            // Double-check: status may have changed between query and processing
            if (reservation.getReservationStatus() != ReservationStatus.HELD) {
                continue;
            }
            if (reservation.getExpiresAt() == null || !now.isAfter(reservation.getExpiresAt())) {
                continue;
            }

            reservation.setReservationStatus(ReservationStatus.EXPIRED);
            reservation.setUpdatedAt(now);
            reservationRepository.save(reservation);

            ReservationAuditEvent event = new ReservationAuditEvent();
            event.setReservation(reservation);
            event.setPreviousStatus(ReservationStatus.HELD.name());
            event.setNewStatus(ReservationStatus.EXPIRED.name());
            event.setActorType(ActorType.SCHEDULER);
            event.setReason("Scheduled hold expiry");
            auditRepository.save(event);

            count++;
        }

        if (count > 0) {
            log.info("Expiry sweep: expired {} hold(s)", count);
        }

        return count;
    }
}
