package com.grydfynd.opengame.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class OpenGameMessageRequest {

    @NotBlank(message = "Message cannot be empty")
    @Size(max = 500, message = "Message must be at most 500 characters")
    private String message;

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
}
