package com.grydfynd.calendar.dto;

import jakarta.validation.constraints.Size;

public class OwnerCancelBookingRequest {

    @Size(max = 500, message = "reason must not exceed 500 characters")
    private String reason;

    @Size(max = 1000, message = "notes must not exceed 1000 characters")
    private String notes;

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
