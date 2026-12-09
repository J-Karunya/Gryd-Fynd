package com.grydfynd.opengame.dto;

import com.grydfynd.opengame.enums.OpenGameStatus;
import com.grydfynd.opengame.enums.ParticipantStatus;
import com.grydfynd.opengame.enums.SkillLevel;

import java.time.Instant;
import java.util.UUID;

public class OpenGameSummaryResponse {

    private UUID gameId;
    private UUID bookingId;
    private String bookingReference;
    private UUID venueId;
    private String venueName;
    private String city;
    private UUID groundId;
    private String groundName;
    private String sportName;
    private String title;
    private String description;
    private SkillLevel skillLevel;
    private int totalSpots;
    private int hostGroupSize;
    private int spotsAvailable;
    private int confirmedCount;
    private int pendingCount;
    private int waitlistCount;
    private int costSharePaise;
    private String costShareDisplay;
    private boolean autoApprove;
    private boolean shareHostPhone;
    private boolean lockedByHost;
    private String statusReason;
    private OpenGameStatus status;
    private Instant startTime;
    private Instant endTime;
    private String timezone;
    private UUID hostUserId;
    private String hostName;
    private String hostPhone;
    private ParticipantStatus myStatus;
    private String myRole;
    private Integer myGroupSize;

    public UUID getGameId() { return gameId; }
    public void setGameId(UUID gameId) { this.gameId = gameId; }

    public UUID getBookingId() { return bookingId; }
    public void setBookingId(UUID bookingId) { this.bookingId = bookingId; }

    public String getBookingReference() { return bookingReference; }
    public void setBookingReference(String bookingReference) { this.bookingReference = bookingReference; }

    public UUID getVenueId() { return venueId; }
    public void setVenueId(UUID venueId) { this.venueId = venueId; }

    public String getVenueName() { return venueName; }
    public void setVenueName(String venueName) { this.venueName = venueName; }

    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }

    public UUID getGroundId() { return groundId; }
    public void setGroundId(UUID groundId) { this.groundId = groundId; }

    public String getGroundName() { return groundName; }
    public void setGroundName(String groundName) { this.groundName = groundName; }

    public String getSportName() { return sportName; }
    public void setSportName(String sportName) { this.sportName = sportName; }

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

    public int getConfirmedCount() { return confirmedCount; }
    public void setConfirmedCount(int confirmedCount) { this.confirmedCount = confirmedCount; }

    public int getPendingCount() { return pendingCount; }
    public void setPendingCount(int pendingCount) { this.pendingCount = pendingCount; }

    public int getWaitlistCount() { return waitlistCount; }
    public void setWaitlistCount(int waitlistCount) { this.waitlistCount = waitlistCount; }

    public int getCostSharePaise() { return costSharePaise; }
    public void setCostSharePaise(int costSharePaise) { this.costSharePaise = costSharePaise; }

    public String getCostShareDisplay() { return costShareDisplay; }
    public void setCostShareDisplay(String costShareDisplay) { this.costShareDisplay = costShareDisplay; }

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

    public String getTimezone() { return timezone; }
    public void setTimezone(String timezone) { this.timezone = timezone; }

    public UUID getHostUserId() { return hostUserId; }
    public void setHostUserId(UUID hostUserId) { this.hostUserId = hostUserId; }

    public String getHostName() { return hostName; }
    public void setHostName(String hostName) { this.hostName = hostName; }

    public String getHostPhone() { return hostPhone; }
    public void setHostPhone(String hostPhone) { this.hostPhone = hostPhone; }

    public ParticipantStatus getMyStatus() { return myStatus; }
    public void setMyStatus(ParticipantStatus myStatus) { this.myStatus = myStatus; }

    public String getMyRole() { return myRole; }
    public void setMyRole(String myRole) { this.myRole = myRole; }

    public Integer getMyGroupSize() { return myGroupSize; }
    public void setMyGroupSize(Integer myGroupSize) { this.myGroupSize = myGroupSize; }
}
