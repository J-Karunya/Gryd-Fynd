package com.grydfynd.opengame.repository;

import com.grydfynd.opengame.entity.OpenGame;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface OpenGameRepository extends JpaRepository<OpenGame, UUID> {

    Optional<OpenGame> findByBookingId(UUID bookingId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT g FROM OpenGame g WHERE g.id = :id")
    Optional<OpenGame> findByIdForUpdate(@Param("id") UUID id);

    @Query("SELECT g FROM OpenGame g WHERE g.status IN ('OPEN', 'FULL') AND g.endTime > :now ORDER BY g.startTime ASC")
    List<OpenGame> findUpcomingPublic(@Param("now") Instant now);

    @Query("SELECT g FROM OpenGame g WHERE g.tenantId = :tenantId AND g.endTime > :since ORDER BY g.startTime ASC")
    List<OpenGame> findByTenantIdRecentAndUpcoming(@Param("tenantId") UUID tenantId, @Param("since") Instant since);

    @Query("SELECT DISTINCT g FROM OpenGame g LEFT JOIN OpenGameParticipant p ON p.gameId = g.id " +
           "WHERE g.hostUserId = :userId OR (p.userId = :userId AND p.status <> 'WITHDRAWN') " +
           "ORDER BY g.startTime DESC")
    List<OpenGame> findMyGames(@Param("userId") UUID userId);

    @Query("SELECT DISTINCT g FROM OpenGame g LEFT JOIN OpenGameParticipant p ON p.gameId = g.id " +
           "WHERE g.id <> :excludeGameId " +
           "  AND g.status IN ('OPEN', 'FULL', 'CLOSED') " +
           "  AND g.startTime < :endTime AND g.endTime > :startTime " +
           "  AND (g.hostUserId = :userId OR (p.userId = :userId AND p.status = 'CONFIRMED'))")
    List<OpenGame> findOverlappingConfirmedGames(
            @Param("userId") UUID userId,
            @Param("excludeGameId") UUID excludeGameId,
            @Param("startTime") Instant startTime,
            @Param("endTime") Instant endTime);

    @Query("SELECT g FROM OpenGame g WHERE g.status IN ('OPEN', 'FULL', 'CLOSED') " +
           "AND g.startTime > :now AND g.startTime <= :horizon ORDER BY g.startTime ASC")
    List<OpenGame> findUpcomingWithinWindow(@Param("now") Instant now, @Param("horizon") Instant horizon);
}
