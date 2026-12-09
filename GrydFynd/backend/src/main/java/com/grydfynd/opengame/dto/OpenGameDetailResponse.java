package com.grydfynd.opengame.dto;

import com.grydfynd.opengame.enums.ParticipantStatus;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public class OpenGameDetailResponse {

    private OpenGameSummaryResponse game;
    private List<ParticipantDto> participants;
    private List<OpenGameMessageResponse> messages;
    private boolean viewerIsHost;
    private boolean viewerIsConfirmed;
    private boolean viewerCanSeeRoster;
    private boolean viewerCanSeeContacts;

    public OpenGameDetailResponse() {}

    public OpenGameDetailResponse(OpenGameSummaryResponse game, List<ParticipantDto> participants) {
        this.game = game;
        this.participants = participants;
    }

    public OpenGameSummaryResponse getGame() { return game; }
    public void setGame(OpenGameSummaryResponse game) { this.game = game; }

    public List<ParticipantDto> getParticipants() { return participants; }
    public void setParticipants(List<ParticipantDto> participants) { this.participants = participants; }

    public List<OpenGameMessageResponse> getMessages() { return messages; }
    public void setMessages(List<OpenGameMessageResponse> messages) { this.messages = messages; }

    public boolean isViewerIsHost() { return viewerIsHost; }
    public void setViewerIsHost(boolean viewerIsHost) { this.viewerIsHost = viewerIsHost; }

    public boolean isViewerIsConfirmed() { return viewerIsConfirmed; }
    public void setViewerIsConfirmed(boolean viewerIsConfirmed) { this.viewerIsConfirmed = viewerIsConfirmed; }

    public boolean isViewerCanSeeRoster() { return viewerCanSeeRoster; }
    public void setViewerCanSeeRoster(boolean viewerCanSeeRoster) { this.viewerCanSeeRoster = viewerCanSeeRoster; }

    public boolean isViewerCanSeeContacts() { return viewerCanSeeContacts; }
    public void setViewerCanSeeContacts(boolean viewerCanSeeContacts) { this.viewerCanSeeContacts = viewerCanSeeContacts; }

    public static class ParticipantDto {
        private UUID participantId;
        private UUID userId;
        private String playerName;
        private String playerPhone;
        private String role;
        private int groupSize;
        private ParticipantStatus status;
        private String note;
        private boolean checkedIn;
        private Instant checkedInAt;
        private Instant joinedAt;

        public UUID getParticipantId() { return participantId; }
        public void setParticipantId(UUID participantId) { this.participantId = participantId; }

        public UUID getUserId() { return userId; }
        public void setUserId(UUID userId) { this.userId = userId; }

        public String getPlayerName() { return playerName; }
        public void setPlayerName(String playerName) { this.playerName = playerName; }

        public String getPlayerPhone() { return playerPhone; }
        public void setPlayerPhone(String playerPhone) { this.playerPhone = playerPhone; }

        public String getRole() { return role; }
        public void setRole(String role) { this.role = role; }

        public int getGroupSize() { return groupSize; }
        public void setGroupSize(int groupSize) { this.groupSize = groupSize; }

        public ParticipantStatus getStatus() { return status; }
        public void setStatus(ParticipantStatus status) { this.status = status; }

        public String getNote() { return note; }
        public void setNote(String note) { this.note = note; }

        public boolean isCheckedIn() { return checkedIn; }
        public void setCheckedIn(boolean checkedIn) { this.checkedIn = checkedIn; }

        public Instant getCheckedInAt() { return checkedInAt; }
        public void setCheckedInAt(Instant checkedInAt) { this.checkedInAt = checkedInAt; }

        public Instant getJoinedAt() { return joinedAt; }
        public void setJoinedAt(Instant joinedAt) { this.joinedAt = joinedAt; }
    }
}
