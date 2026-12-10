package com.grydfynd.notification.entity;

import com.grydfynd.notification.enums.NotificationCategory;
import jakarta.persistence.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "notifications")
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private NotificationCategory category;

    @Column(nullable = false, length = 160)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String message;

    @Column(name = "booking_id")
    private UUID bookingId;

    @Column(name = "open_game_id")
    private UUID openGameId;

    @Column(name = "action_url", length = 255)
    private String actionUrl;

    @Column(name = "is_read", nullable = false)
    private boolean read = false;

    @Column(name = "requires_attendance_response", nullable = false)
    private boolean requiresAttendanceResponse = false;

    @Column(name = "attendance_response", length = 30)
    private String attendanceResponse;

    @Column(name = "responded_at")
    private Instant respondedAt;

    @Column(name = "dedup_key", unique = true, length = 150)
    private String dedupKey;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Notification() {}

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }

    public NotificationCategory getCategory() { return category; }
    public void setCategory(NotificationCategory category) { this.category = category; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public UUID getBookingId() { return bookingId; }
    public void setBookingId(UUID bookingId) { this.bookingId = bookingId; }

    public UUID getOpenGameId() { return openGameId; }
    public void setOpenGameId(UUID openGameId) { this.openGameId = openGameId; }

    public String getActionUrl() { return actionUrl; }
    public void setActionUrl(String actionUrl) { this.actionUrl = actionUrl; }

    public boolean isRead() { return read; }
    public void setRead(boolean read) { this.read = read; }

    public boolean isRequiresAttendanceResponse() { return requiresAttendanceResponse; }
    public void setRequiresAttendanceResponse(boolean requiresAttendanceResponse) {
        this.requiresAttendanceResponse = requiresAttendanceResponse;
    }

    public String getAttendanceResponse() { return attendanceResponse; }
    public void setAttendanceResponse(String attendanceResponse) { this.attendanceResponse = attendanceResponse; }

    public Instant getRespondedAt() { return respondedAt; }
    public void setRespondedAt(Instant respondedAt) { this.respondedAt = respondedAt; }

    public String getDedupKey() { return dedupKey; }
    public void setDedupKey(String dedupKey) { this.dedupKey = dedupKey; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
