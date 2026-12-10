package com.grydfynd.opengame.dto;

import com.grydfynd.opengame.enums.OpenGameStatus;
import com.grydfynd.opengame.enums.SkillLevel;

import java.time.Instant;
import java.util.UUID;

public class OwnerOpenGameResponse {

    private UUID gameId;
    private UUID bookingId;
    private String bookingReference;
    private UUID venueId;
    private String venueName;
    private UUID groundId;
    private String groundName;
    private String sportName;
    private String title;
    private SkillLevel skillLevel;
    private String hostName;
    private String hostPhone;
    private int totalSpots;
    private int confirmedPlayers;
    private int pendingRequests;
    private int checkedInPlayers;
    private int spotsAvailable;
    private String costShareDisplay;
    private boolean autoApprove;
    private String statusReason;
    private OpenGameStatus status;
    private Instant startTime;
    private Instant endTime;
    private String timezone;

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

    public UUID getGroundId() { return groundId; }
    public void setGroundId(UUID groundId) { this.groundId = groundId; }

    public String getGroundName() { return groundName; }
    public void setGroundName(String groundName) { this.groundName = groundName; }

    public String getSportName() { return sportName; }
    public void setSportName(String sportName) { this.sportName = sportName; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public SkillLevel getSkillLevel() { return skillLevel; }
    public void setSkillLevel(SkillLevel skillLevel) { this.skillLevel = skillLevel; }

    public String getHostName() { return hostName; }
    public void setHostName(String hostName) { this.hostName = hostName; }

    public String getHostPhone() { return hostPhone; }
    public void setHostPhone(String hostPhone) { this.hostPhone = hostPhone; }

    public int getTotalSpots() { return totalSpots; }
    public void setTotalSpots(int totalSpots) { this.totalSpots = totalSpots; }

    public int getConfirmedPlayers() { return confirmedPlayers; }
    public void setConfirmedPlayers(int confirmedPlayers) { this.confirmedPlayers = confirmedPlayers; }

    public int getPendingRequests() { return pendingRequests; }
    public void setPendingRequests(int pendingRequests) { this.pendingRequests = pendingRequests; }

    public int getCheckedInPlayers() { return checkedInPlayers; }
    public void setCheckedInPlayers(int checkedInPlayers) { this.checkedInPlayers = checkedInPlayers; }

    public int getSpotsAvailable() { return spotsAvailable; }
    public void setSpotsAvailable(int spotsAvailable) { this.spotsAvailable = spotsAvailable; }

    public String getCostShareDisplay() { return costShareDisplay; }
    public void setCostShareDisplay(String costShareDisplay) { this.costShareDisplay = costShareDisplay; }

    public boolean isAutoApprove() { return autoApprove; }
    public void setAutoApprove(boolean autoApprove) { this.autoApprove = autoApprove; }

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
}
