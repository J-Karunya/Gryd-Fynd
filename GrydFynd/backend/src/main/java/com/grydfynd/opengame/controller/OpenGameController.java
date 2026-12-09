package com.grydfynd.opengame.controller;

import com.grydfynd.auth.security.UserPrincipal;
import com.grydfynd.opengame.dto.*;
import com.grydfynd.opengame.enums.SkillLevel;
import com.grydfynd.opengame.service.OpenGameService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class OpenGameController {

    private final OpenGameService openGameService;

    public OpenGameController(OpenGameService openGameService) {
        this.openGameService = openGameService;
    }

    @GetMapping("/open-games")
    public ResponseEntity<List<OpenGameSummaryResponse>> listPublicGames(
            @RequestParam(required = false) String sport,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) SkillLevel skillLevel,
            @AuthenticationPrincipal UserPrincipal principal) {
        UUID viewerId = principal != null ? principal.getId() : null;
        return ResponseEntity.ok(openGameService.listPublicGames(sport, city, skillLevel, viewerId));
    }

    @GetMapping("/open-games/my")
    public ResponseEntity<List<OpenGameSummaryResponse>> getMyGames(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(openGameService.getMyGames(principal.getId()));
    }

    @GetMapping("/open-games/by-booking/{bookingId}")
    public ResponseEntity<OpenGameSummaryResponse> getByBookingId(
            @PathVariable UUID bookingId,
            @AuthenticationPrincipal UserPrincipal principal) {
        UUID viewerId = principal != null ? principal.getId() : null;
        return openGameService.findSummaryByBookingId(bookingId, viewerId)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @GetMapping("/open-games/{gameId}")
    public ResponseEntity<OpenGameDetailResponse> getGameDetail(
            @PathVariable UUID gameId,
            @AuthenticationPrincipal UserPrincipal principal) {
        UUID viewerId = principal != null ? principal.getId() : null;
        return ResponseEntity.ok(openGameService.getOpenGameDetail(gameId, viewerId));
    }

    @PostMapping("/open-games")
    public ResponseEntity<OpenGameDetailResponse> createOpenGame(
            @Valid @RequestBody CreateOpenGameRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        OpenGameDetailResponse created = openGameService.createOpenGame(request, principal.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PatchMapping("/open-games/{gameId}")
    public ResponseEntity<OpenGameDetailResponse> updateOpenGame(
            @PathVariable UUID gameId,
            @Valid @RequestBody UpdateOpenGameRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(openGameService.updateOpenGame(gameId, request, principal.getId()));
    }

    @PostMapping("/open-games/{gameId}/join")
    public ResponseEntity<OpenGameDetailResponse> joinOpenGame(
            @PathVariable UUID gameId,
            @Valid @RequestBody JoinOpenGameRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(openGameService.joinOpenGame(gameId, request, principal.getId()));
    }

    @PostMapping("/open-games/{gameId}/participants/{participantId}/decision")
    public ResponseEntity<OpenGameDetailResponse> decideParticipant(
            @PathVariable UUID gameId,
            @PathVariable UUID participantId,
            @RequestBody ParticipantDecisionRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(openGameService.decideParticipant(gameId, participantId, request, principal.getId()));
    }

    @PostMapping("/open-games/{gameId}/withdraw")
    public ResponseEntity<OpenGameDetailResponse> withdrawFromGame(
            @PathVariable UUID gameId,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(openGameService.withdrawFromGame(gameId, principal.getId()));
    }

    @PostMapping("/open-games/{gameId}/cancel")
    public ResponseEntity<OpenGameDetailResponse> cancelOpenGame(
            @PathVariable UUID gameId,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(openGameService.cancelOpenGame(gameId, principal.getId()));
    }

    @PostMapping("/open-games/{gameId}/messages")
    public ResponseEntity<OpenGameDetailResponse> postPlayerMessage(
            @PathVariable UUID gameId,
            @Valid @RequestBody OpenGameMessageRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(openGameService.postPlayerMessage(gameId, request, principal.getId()));
    }

    @GetMapping("/tenants/{tenantId}/open-games")
    public ResponseEntity<List<OwnerOpenGameResponse>> getTenantOpenGames(
            @PathVariable UUID tenantId,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(openGameService.getTenantOpenGames(tenantId, principal.getId()));
    }

    @GetMapping("/tenants/{tenantId}/open-games/{gameId}")
    public ResponseEntity<OpenGameDetailResponse> getTenantOpenGameDetail(
            @PathVariable UUID tenantId,
            @PathVariable UUID gameId,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(openGameService.getTenantOpenGameDetail(tenantId, gameId, principal.getId()));
    }

    @PatchMapping("/tenants/{tenantId}/open-games/{gameId}/status")
    public ResponseEntity<OpenGameDetailResponse> updateTenantOpenGameStatus(
            @PathVariable UUID tenantId,
            @PathVariable UUID gameId,
            @Valid @RequestBody OwnerOpenGameStatusRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(
                openGameService.updateTenantOpenGameStatus(tenantId, gameId, request, principal.getId()));
    }

    @PostMapping("/tenants/{tenantId}/open-games/{gameId}/participants/{participantId}/check-in")
    public ResponseEntity<OpenGameDetailResponse> checkInParticipant(
            @PathVariable UUID tenantId,
            @PathVariable UUID gameId,
            @PathVariable UUID participantId,
            @RequestBody(required = false) OwnerCheckInRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        OwnerCheckInRequest body = request != null ? request : new OwnerCheckInRequest();
        return ResponseEntity.ok(
                openGameService.checkInTenantParticipant(tenantId, gameId, participantId, body, principal.getId()));
    }

    @PostMapping("/tenants/{tenantId}/open-games/{gameId}/messages")
    public ResponseEntity<OpenGameDetailResponse> postTenantMessage(
            @PathVariable UUID tenantId,
            @PathVariable UUID gameId,
            @Valid @RequestBody OpenGameMessageRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(openGameService.postTenantMessage(tenantId, gameId, request, principal.getId()));
    }
}
