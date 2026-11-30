package com.grydfynd.tenant.service;

import com.grydfynd.auth.entity.User;
import com.grydfynd.auth.enums.MembershipStatus;
import com.grydfynd.auth.enums.RoleType;
import com.grydfynd.auth.repository.UserRepository;
import com.grydfynd.common.exception.DuplicateResourceException;
import com.grydfynd.common.exception.ResourceNotFoundException;
import com.grydfynd.tenant.dto.AddStaffRequest;
import com.grydfynd.tenant.dto.TenantCreateRequest;
import com.grydfynd.tenant.dto.TenantMemberResponse;
import com.grydfynd.tenant.dto.TenantResponse;
import com.grydfynd.tenant.entity.Tenant;
import com.grydfynd.tenant.entity.TenantMembership;
import com.grydfynd.tenant.repository.TenantMembershipRepository;
import com.grydfynd.tenant.repository.TenantRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class TenantService {

    private final TenantRepository tenantRepository;
    private final TenantMembershipRepository tenantMembershipRepository;
    private final UserRepository userRepository;

    public TenantService(TenantRepository tenantRepository,
                         TenantMembershipRepository tenantMembershipRepository,
                         UserRepository userRepository) {
        this.tenantRepository = tenantRepository;
        this.tenantMembershipRepository = tenantMembershipRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public TenantResponse createTenant(UUID userId, TenantCreateRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Tenant tenant = new Tenant(
                user,
                request.getBusinessName().trim(),
                request.getBusinessEmail() != null ? request.getBusinessEmail().trim().toLowerCase() : null,
                request.getBusinessPhone() != null ? request.getBusinessPhone().trim() : null,
                request.getCity().trim(),
                request.getState().trim()
        );

        Tenant savedTenant = tenantRepository.save(tenant);

        TenantMembership membership = new TenantMembership(savedTenant, user, RoleType.VENUE_OWNER);
        tenantMembershipRepository.save(membership);

        if (!user.getGlobalRoles().contains(RoleType.VENUE_OWNER)) {
            user.getGlobalRoles().add(RoleType.VENUE_OWNER);
            userRepository.save(user);
        }

        return mapToTenantResponse(savedTenant);
    }

    @Transactional(readOnly = true)
    public TenantResponse getTenant(UUID userId, UUID tenantId) {
        Tenant tenant = tenantRepository.findByIdActive(tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Tenant not found"));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        boolean isPlatformAdmin = user.getGlobalRoles().contains(RoleType.PLATFORM_ADMIN);
        boolean isMember = tenantMembershipRepository
                .findByTenantIdAndUserIdAndStatus(tenantId, userId, MembershipStatus.ACTIVE)
                .isPresent();

        if (!isPlatformAdmin && !isMember) {
            throw new AccessDeniedException("Access denied: You are not an authorized member of this facility tenant");
        }

        return mapToTenantResponse(tenant);
    }

    @Transactional(readOnly = true)
    public List<TenantMemberResponse> getTenantMembers(UUID userId, UUID tenantId) {
        Tenant tenant = tenantRepository.findByIdActive(tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Tenant not found"));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        boolean isPlatformAdmin = user.getGlobalRoles().contains(RoleType.PLATFORM_ADMIN);
        Optional<TenantMembership> membership = tenantMembershipRepository
                .findByTenantIdAndUserIdAndStatus(tenantId, userId, MembershipStatus.ACTIVE);

        boolean isAuthorizedManager = membership.isPresent() &&
                (membership.get().getRole() == RoleType.VENUE_OWNER || membership.get().getRole() == RoleType.VENUE_MANAGER);

        if (!isPlatformAdmin && !isAuthorizedManager) {
            throw new AccessDeniedException("Access denied: Only venue owners and managers can view staff memberships");
        }

        return tenantMembershipRepository.findAllByTenantIdActive(tenantId)
                .stream()
                .map(this::mapToMemberResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public TenantMemberResponse addStaff(UUID userId, UUID tenantId, AddStaffRequest request) {
        Tenant tenant = tenantRepository.findByIdActive(tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Tenant not found"));

        User caller = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        boolean isPlatformAdmin = caller.getGlobalRoles().contains(RoleType.PLATFORM_ADMIN);
        Optional<TenantMembership> callerMembership = tenantMembershipRepository
                .findByTenantIdAndUserIdAndStatus(tenantId, userId, MembershipStatus.ACTIVE);

        boolean isOwner = callerMembership.isPresent() && callerMembership.get().getRole() == RoleType.VENUE_OWNER;

        if (!isPlatformAdmin && !isOwner) {
            throw new AccessDeniedException("Access denied: Only venue owners can manage staff memberships");
        }

        // Restrict role: cannot assign VENUE_OWNER, PLATFORM_ADMIN or FINANCE_MANAGER through staff invite
        if (request.getRole() == RoleType.VENUE_OWNER ||
            request.getRole() == RoleType.PLATFORM_ADMIN ||
            request.getRole() == RoleType.FINANCE_MANAGER) {
            throw new IllegalArgumentException("Cannot assign privileged role '" + request.getRole() + "' through staff membership");
        }

        String targetEmail = request.getEmail().trim().toLowerCase();
        User targetUser = userRepository.findByEmailActive(targetEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User with email '" + targetEmail + "' is not registered. They must create an account first."));

        Optional<TenantMembership> existingMembership = tenantMembershipRepository
                .findByTenantIdAndUserIdAndStatus(tenantId, targetUser.getId(), MembershipStatus.ACTIVE);

        if (existingMembership.isPresent()) {
            throw new DuplicateResourceException("User is already an active member of this facility tenant");
        }

        TenantMembership membership = new TenantMembership(tenant, targetUser, request.getRole());
        TenantMembership saved = tenantMembershipRepository.save(membership);

        return mapToMemberResponse(saved);
    }

    @Transactional
    public void revokeStaff(UUID userId, UUID tenantId, UUID targetUserId) {
        if (userId.equals(targetUserId)) {
            throw new IllegalArgumentException("Venue owners cannot revoke their own ownership membership");
        }

        Tenant tenant = tenantRepository.findByIdActive(tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Tenant not found"));

        User caller = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        boolean isPlatformAdmin = caller.getGlobalRoles().contains(RoleType.PLATFORM_ADMIN);
        Optional<TenantMembership> callerMembership = tenantMembershipRepository
                .findByTenantIdAndUserIdAndStatus(tenantId, userId, MembershipStatus.ACTIVE);

        boolean isOwner = callerMembership.isPresent() && callerMembership.get().getRole() == RoleType.VENUE_OWNER;

        if (!isPlatformAdmin && !isOwner) {
            throw new AccessDeniedException("Access denied: Only venue owners can revoke staff memberships");
        }

        TenantMembership targetMembership = tenantMembershipRepository
                .findByTenantIdAndUserIdAndStatus(tenantId, targetUserId, MembershipStatus.ACTIVE)
                .orElseThrow(() -> new ResourceNotFoundException("Active staff membership not found for this user in tenant"));

        targetMembership.setMembershipStatus(MembershipStatus.REVOKED);
        tenantMembershipRepository.save(targetMembership);
    }

    private TenantResponse mapToTenantResponse(Tenant tenant) {
        return new TenantResponse(
                tenant.getId(),
                tenant.getOwner().getId(),
                tenant.getBusinessName(),
                tenant.getBusinessEmail(),
                tenant.getBusinessPhone(),
                tenant.getCity(),
                tenant.getState(),
                tenant.getTenantStatus(),
                tenant.getCreatedAt()
        );
    }

    private TenantMemberResponse mapToMemberResponse(TenantMembership m) {
        return new TenantMemberResponse(
                m.getId(),
                m.getUser().getId(),
                m.getUser().getFullName(),
                m.getUser().getEmail(),
                m.getRole(),
                m.getMembershipStatus(),
                m.getCreatedAt()
        );
    }
}
