package com.grydfynd.opengame.dto;

import com.grydfynd.opengame.enums.SkillLevel;
import jakarta.validation.constraints.*;

import java.util.UUID;

public class CreateOpenGameRequest {

    @NotNull(message = "Booking ID is required")
    private UUID bookingId;

    @NotBlank(message = "Game title is required")
    @Size(min = 3, max = 140, message = "Title must be between 3 and 140 characters")
    private String title;

    @Size(max = 1000, message = "Description must be at most 1000 characters")
    private String description;

    private SkillLevel skillLevel = SkillLevel.ALL_LEVELS;

    @Min(value = 2, message = "Total spots must be at least 2")
    @Max(value = 30, message = "Total spots cannot exceed 30")
    private int totalSpots = 10;

    @Min(value = 1, message = "Your group size must be at least 1")
    private int hostGroupSize = 1;

    @Min(value = 0, message = "Cost share cannot be negative")
    private int costSharePaise = 0;

    private boolean autoApprove = true;
    private boolean shareHostPhone = false;

    public UUID getBookingId() { return bookingId; }
    public void setBookingId(UUID bookingId) { this.bookingId = bookingId; }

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

    public int getCostSharePaise() { return costSharePaise; }
    public void setCostSharePaise(int costSharePaise) { this.costSharePaise = costSharePaise; }

    public boolean isAutoApprove() { return autoApprove; }
    public void setAutoApprove(boolean autoApprove) { this.autoApprove = autoApprove; }

    public boolean isShareHostPhone() { return shareHostPhone; }
    public void setShareHostPhone(boolean shareHostPhone) { this.shareHostPhone = shareHostPhone; }
}
