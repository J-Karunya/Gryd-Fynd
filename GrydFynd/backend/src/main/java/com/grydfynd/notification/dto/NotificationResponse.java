package com.grydfynd.notification.dto;

import com.grydfynd.notification.enums.NotificationCategory;

import java.time.Instant;
import java.util.UUID;

public class NotificationResponse {

    private UUID notificationId;
    private NotificationCategory category;
    private String title;
    private String message;
    private UUID bookingId;
    private UUID openGameId;
    private String actionUrl;
    private boolean read;
    private boolean requiresAttendanceResponse;
    private String attendanceResponse;
    private Instant respondedAt;
    private Instant createdAt;

    public UUID getNotificationId() { return notificationId; }
    public void setNotificationId(UUID notificationId) { this.notificationId = notificationId; }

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

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
