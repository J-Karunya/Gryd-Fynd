package com.grydfynd.opengame.dto;

import com.grydfynd.opengame.enums.SkillLevel;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

public class UpdateOpenGameRequest {

    @Size(min = 3, max = 140, message = "Title must be between 3 and 140 characters")
    private String title;

    @Size(max = 1000, message = "Description must be at most 1000 characters")
    private String description;

    private SkillLevel skillLevel;

    @Min(value = 2, message = "Total spots must be at least 2")
    @Max(value = 30, message = "Total spots cannot exceed 30")
    private Integer totalSpots;

    @Min(value = 0, message = "Cost share cannot be negative")
    private Integer costSharePaise;

    private Boolean autoApprove;
    private Boolean shareHostPhone;
    private Boolean lockedByHost;

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public SkillLevel getSkillLevel() { return skillLevel; }
    public void setSkillLevel(SkillLevel skillLevel) { this.skillLevel = skillLevel; }

    public Integer getTotalSpots() { return totalSpots; }
    public void setTotalSpots(Integer totalSpots) { this.totalSpots = totalSpots; }

    public Integer getCostSharePaise() { return costSharePaise; }
    public void setCostSharePaise(Integer costSharePaise) { this.costSharePaise = costSharePaise; }

    public Boolean getAutoApprove() { return autoApprove; }
    public void setAutoApprove(Boolean autoApprove) { this.autoApprove = autoApprove; }

    public Boolean getShareHostPhone() { return shareHostPhone; }
    public void setShareHostPhone(Boolean shareHostPhone) { this.shareHostPhone = shareHostPhone; }

    public Boolean getLockedByHost() { return lockedByHost; }
    public void setLockedByHost(Boolean lockedByHost) { this.lockedByHost = lockedByHost; }
}
