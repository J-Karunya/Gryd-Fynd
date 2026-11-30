package com.grydfynd.tenant.dto;

import com.grydfynd.auth.enums.MembershipStatus;
import com.grydfynd.auth.enums.RoleType;

import java.time.Instant;
import java.util.UUID;

public class TenantMemberResponse {

    private UUID id;
    private UUID userId;
    private String fullName;
    private String email;
    private RoleType role;
    private MembershipStatus membershipStatus;
    private Instant createdAt;

    public TenantMemberResponse() {}

    public TenantMemberResponse(UUID id, UUID userId, String fullName, String email,
                                RoleType role, MembershipStatus membershipStatus, Instant createdAt) {
        this.id = id;
        this.userId = userId;
        this.fullName = fullName;
        this.email = email;
        this.role = role;
        this.membershipStatus = membershipStatus;
        this.createdAt = createdAt;
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public RoleType getRole() { return role; }
    public void setRole(RoleType role) { this.role = role; }

    public MembershipStatus getMembershipStatus() { return membershipStatus; }
    public void setMembershipStatus(MembershipStatus membershipStatus) { this.membershipStatus = membershipStatus; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
