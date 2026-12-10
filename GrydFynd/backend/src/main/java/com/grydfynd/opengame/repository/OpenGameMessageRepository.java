package com.grydfynd.opengame.repository;

import com.grydfynd.opengame.entity.OpenGameMessage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface OpenGameMessageRepository extends JpaRepository<OpenGameMessage, UUID> {

    List<OpenGameMessage> findByGameIdOrderByCreatedAtAsc(UUID gameId);
}
