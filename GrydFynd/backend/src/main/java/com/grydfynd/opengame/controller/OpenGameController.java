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

    @GetMapping("/tenants/{tenantId}/open-games")
    public ResponseEntity<List<OwnerOpenGameResponse>> getTenantOpenGames(
            @PathVariable UUID tenantId,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(openGameService.getTenantOpenGames(tenantId, principal.getId()));
    }
}
