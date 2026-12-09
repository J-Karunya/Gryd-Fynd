package com.grydfynd.opengame.dto;

import com.grydfynd.opengame.enums.OpenGameStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class OwnerOpenGameStatusRequest {

    @NotNull(message = "Target status is required")
    private OpenGameStatus status;

    @Size(max = 255, message = "Reason must be at most 255 characters")
    private String reason;

    public OpenGameStatus getStatus() { return status; }
    public void setStatus(OpenGameStatus status) { this.status = status; }

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
}
