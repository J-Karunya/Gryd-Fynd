package com.grydfynd.tenant.dto;

import com.grydfynd.auth.enums.MembershipStatus;
import com.grydfynd.auth.enums.RoleType;

import java.util.UUID;

public class TenantMembershipDto {

    private UUID tenantId;
    private String businessName;
    private RoleType role;
    private MembershipStatus membershipStatus;

    public TenantMembershipDto() {}

    public TenantMembershipDto(UUID tenantId, String businessName, RoleType role, MembershipStatus membershipStatus) {
        this.tenantId = tenantId;
        this.businessName = businessName;
        this.role = role;
        this.membershipStatus = membershipStatus;
    }

    public UUID getTenantId() { return tenantId; }
    public void setTenantId(UUID tenantId) { this.tenantId = tenantId; }

    public String getBusinessName() { return businessName; }
    public void setBusinessName(String businessName) { this.businessName = businessName; }

    public RoleType getRole() { return role; }
    public void setRole(RoleType role) { this.role = role; }

    public MembershipStatus getMembershipStatus() { return membershipStatus; }
    public void setMembershipStatus(MembershipStatus membershipStatus) { this.membershipStatus = membershipStatus; }
}
