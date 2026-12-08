package com.grydfynd.opengame.repository;

import com.grydfynd.opengame.entity.OpenGameParticipant;
import com.grydfynd.opengame.enums.ParticipantStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface OpenGameParticipantRepository extends JpaRepository<OpenGameParticipant, UUID> {

    Optional<OpenGameParticipant> findByGameIdAndUserId(UUID gameId, UUID userId);

    List<OpenGameParticipant> findByGameIdOrderByJoinedAtAsc(UUID gameId);

    List<OpenGameParticipant> findByGameIdIn(List<UUID> gameIds);

    List<OpenGameParticipant> findByGameIdAndStatusOrderByJoinedAtAsc(UUID gameId, ParticipantStatus status);
}
