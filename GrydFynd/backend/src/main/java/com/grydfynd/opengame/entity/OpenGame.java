package com.grydfynd.opengame.entity;

import com.grydfynd.opengame.enums.OpenGameStatus;
import com.grydfynd.opengame.enums.SkillLevel;
import jakarta.persistence.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "open_games")
public class OpenGame {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "booking_id", nullable = false, unique = true)
    private UUID bookingId;

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Column(name = "venue_id", nullable = false)
    private UUID venueId;

    @Column(name = "ground_id", nullable = false)
    private UUID groundId;

    @Column(name = "host_user_id", nullable = false)
    private UUID hostUserId;

    @Column(name = "sport_id", nullable = false)
    private UUID sportId;

    @Column(nullable = false, length = 140)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(name = "skill_level", nullable = false, length = 30)
    private SkillLevel skillLevel = SkillLevel.ALL_LEVELS;

    @Column(name = "total_spots", nullable = false)
    private int totalSpots;

    @Column(name = "host_group_size", nullable = false)
    private int hostGroupSize = 1;

    @Column(name = "spots_available", nullable = false)
    private int spotsAvailable;

    @Column(name = "cost_share_paise", nullable = false)
    private int costSharePaise = 0;

    @Column(name = "auto_approve", nullable = false)
    private boolean autoApprove = true;

    @Column(name = "share_host_phone", nullable = false)
    private boolean shareHostPhone = false;

    @Column(name = "locked_by_host", nullable = false)
    private boolean lockedByHost = false;

    @Column(name = "status_reason", length = 255)
    private String statusReason;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private OpenGameStatus status = OpenGameStatus.OPEN;

    @Column(name = "start_time", nullable = false)
    private Instant startTime;

    @Column(name = "end_time", nullable = false)
    private Instant endTime;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public OpenGame() {}

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public UUID getBookingId() { return bookingId; }
    public void setBookingId(UUID bookingId) { this.bookingId = bookingId; }

    public UUID getTenantId() { return tenantId; }
    public void setTenantId(UUID tenantId) { this.tenantId = tenantId; }

    public UUID getVenueId() { return venueId; }
    public void setVenueId(UUID venueId) { this.venueId = venueId; }

    public UUID getGroundId() { return groundId; }
    public void setGroundId(UUID groundId) { this.groundId = groundId; }

    public UUID getHostUserId() { return hostUserId; }
    public void setHostUserId(UUID hostUserId) { this.hostUserId = hostUserId; }

    public UUID getSportId() { return sportId; }
    public void setSportId(UUID sportId) { this.sportId = sportId; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public SkillLevel getSkillLevel() { return skillLevel; }
    public void setSkillLevel(SkillLevel skillLevel) { this.skillLevel = skillLevel; }

    public int getTotalSpots() { return totalSpots; }
    public void setTotalSpots(int totalSpots) { this.totalSpots = totalSpots; }

    public int getHostGroupSize() { return hostGroupSize; }
    public void setHostGroupSize(int hostGroupSize) { this.hostGroupSize = hostGroupSize; }

    public int getSpotsAvailable() { return spotsAvailable; }
    public void setSpotsAvailable(int spotsAvailable) { this.spotsAvailable = spotsAvailable; }

    public int getCostSharePaise() { return costSharePaise; }
    public void setCostSharePaise(int costSharePaise) { this.costSharePaise = costSharePaise; }

    public boolean isAutoApprove() { return autoApprove; }
    public void setAutoApprove(boolean autoApprove) { this.autoApprove = autoApprove; }

    public boolean isShareHostPhone() { return shareHostPhone; }
    public void setShareHostPhone(boolean shareHostPhone) { this.shareHostPhone = shareHostPhone; }

    public boolean isLockedByHost() { return lockedByHost; }
    public void setLockedByHost(boolean lockedByHost) { this.lockedByHost = lockedByHost; }

    public String getStatusReason() { return statusReason; }
    public void setStatusReason(String statusReason) { this.statusReason = statusReason; }

    public OpenGameStatus getStatus() { return status; }
    public void setStatus(OpenGameStatus status) { this.status = status; }

    public Instant getStartTime() { return startTime; }
    public void setStartTime(Instant startTime) { this.startTime = startTime; }

    public Instant getEndTime() { return endTime; }
    public void setEndTime(Instant endTime) { this.endTime = endTime; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
