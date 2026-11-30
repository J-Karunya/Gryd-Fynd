package com.grydfynd.tenant.dto;

import com.grydfynd.auth.enums.RoleType;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class AddStaffRequest {

    @NotBlank(message = "Staff email is required")
    @Email(message = "Email must be valid")
    private String email;

    @NotNull(message = "Role is required")
    private RoleType role;

    public AddStaffRequest() {}

    public AddStaffRequest(String email, RoleType role) {
        this.email = email;
        this.role = role;
    }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public RoleType getRole() { return role; }
    public void setRole(RoleType role) { this.role = role; }
}
