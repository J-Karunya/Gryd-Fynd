package com.grydfynd.venue.repository;

import com.grydfynd.venue.entity.Venue;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface VenueRepository extends JpaRepository<Venue, UUID> {

    @Query("SELECT v FROM Venue v WHERE v.tenant.id = :tenantId AND v.deletedAt IS NULL ORDER BY v.createdAt DESC")
    List<Venue> findAllByTenantIdActive(UUID tenantId);

    @Query("SELECT v FROM Venue v LEFT JOIN FETCH v.amenities WHERE v.id = :id AND v.deletedAt IS NULL")
    Optional<Venue> findByIdActive(UUID id);

    boolean existsBySlugAndDeletedAtIsNull(String slug);

    boolean existsBySlugAndIdNotAndDeletedAtIsNull(String slug, UUID id);
}
