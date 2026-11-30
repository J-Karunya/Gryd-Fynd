package com.grydfynd.booking.repository;

import com.grydfynd.booking.entity.BookingDetails;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface BookingDetailsRepository extends JpaRepository<BookingDetails, UUID> {

    Optional<BookingDetails> findByReservationId(UUID reservationId);

    Optional<BookingDetails> findByBookingReference(String bookingReference);

    @Query("""
        SELECT bd FROM BookingDetails bd
        JOIN FETCH bd.reservation r
        JOIN FETCH r.ground g
        JOIN FETCH g.venue v
        WHERE bd.customer.id = :customerId
        ORDER BY bd.createdAt DESC
        """)
    Page<BookingDetails> findByCustomerIdWithDetails(
        @Param("customerId") UUID customerId,
        Pageable pageable
    );

    @Query("""
        SELECT bd FROM BookingDetails bd
        JOIN FETCH bd.reservation r
        JOIN FETCH r.ground g
        JOIN FETCH g.venue v
        JOIN FETCH g.sport
        WHERE bd.id = :id
        """)
    Optional<BookingDetails> findByIdWithFullDetails(@Param("id") UUID id);
}
