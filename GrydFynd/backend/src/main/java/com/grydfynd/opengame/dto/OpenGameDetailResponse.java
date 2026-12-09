package com.grydfynd.opengame.dto;

import com.grydfynd.opengame.enums.ParticipantStatus;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public class OpenGameDetailResponse {

    private OpenGameSummaryResponse game;
    private List<ParticipantDto> participants;

    public OpenGameDetailResponse() {}

    public OpenGameDetailResponse(OpenGameSummaryResponse game, List<ParticipantDto> participants) {
        this.game = game;
        this.participants = participants;
    }

    public OpenGameSummaryResponse getGame() { return game; }
    public void setGame(OpenGameSummaryResponse game) { this.game = game; }

    public List<ParticipantDto> getParticipants() { return participants; }
    public void setParticipants(List<ParticipantDto> participants) { this.participants = participants; }

    public static class ParticipantDto {
        private UUID participantId;
        private UUID userId;
        private String playerName;
        private String playerPhone;
        private String role;
        private int groupSize;
        private ParticipantStatus status;
        private String note;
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

        public Instant getJoinedAt() { return joinedAt; }
        public void setJoinedAt(Instant joinedAt) { this.joinedAt = joinedAt; }
    }
}
