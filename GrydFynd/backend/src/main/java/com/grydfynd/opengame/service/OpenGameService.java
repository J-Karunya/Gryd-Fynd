package com.grydfynd.opengame.service;

import com.grydfynd.auth.entity.User;
import com.grydfynd.auth.repository.UserRepository;
import com.grydfynd.booking.entity.BookingDetails;
import com.grydfynd.booking.exception.InvalidBookingStateException;
import com.grydfynd.booking.repository.BookingDetailsRepository;
import com.grydfynd.common.exception.ResourceNotFoundException;
import com.grydfynd.inventory.enums.ReservationStatus;
import com.grydfynd.opengame.dto.*;
import com.grydfynd.opengame.entity.OpenGame;
import com.grydfynd.opengame.entity.OpenGameParticipant;
import com.grydfynd.opengame.enums.OpenGameStatus;
import com.grydfynd.opengame.enums.ParticipantStatus;
import com.grydfynd.opengame.enums.SkillLevel;
import com.grydfynd.opengame.repository.OpenGameParticipantRepository;
import com.grydfynd.opengame.repository.OpenGameRepository;
import com.grydfynd.tenant.service.TenantAccessService;
import com.grydfynd.venue.entity.Ground;
import com.grydfynd.venue.entity.Sport;
import com.grydfynd.venue.entity.Venue;
import com.grydfynd.venue.repository.GroundRepository;
import com.grydfynd.venue.repository.SportRepository;
import com.grydfynd.venue.repository.VenueRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class OpenGameService {

    private final OpenGameRepository openGameRepository;
    private final OpenGameParticipantRepository participantRepository;
    private final BookingDetailsRepository bookingDetailsRepository;
    private final VenueRepository venueRepository;
    private final GroundRepository groundRepository;
    private final SportRepository sportRepository;
    private final UserRepository userRepository;
    private final TenantAccessService tenantAccessService;

    public OpenGameService(
            OpenGameRepository openGameRepository,
            OpenGameParticipantRepository participantRepository,
            BookingDetailsRepository bookingDetailsRepository,
            VenueRepository venueRepository,
            GroundRepository groundRepository,
            SportRepository sportRepository,
            UserRepository userRepository,
            TenantAccessService tenantAccessService) {
        this.openGameRepository = openGameRepository;
        this.participantRepository = participantRepository;
        this.bookingDetailsRepository = bookingDetailsRepository;
        this.venueRepository = venueRepository;
        this.groundRepository = groundRepository;
        this.sportRepository = sportRepository;
        this.userRepository = userRepository;
        this.tenantAccessService = tenantAccessService;
    }

    @Transactional
    public OpenGameDetailResponse createOpenGame(CreateOpenGameRequest request, UUID actorUserId) {
        BookingDetails booking = bookingDetailsRepository.findByIdWithFullDetails(request.getBookingId())
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found: " + request.getBookingId()));

        if (booking.getCustomer() == null || !booking.getCustomer().getId().equals(actorUserId)) {
            throw new AccessDeniedException("Only the customer who holds this booking can host an Open Game.");
        }

        if (booking.getReservation().getReservationStatus() != ReservationStatus.CONFIRMED) {
            throw new InvalidBookingStateException("Only confirmed bookings can be opened to other players.");
        }

        Instant now = Instant.now();
        if (!booking.getReservation().getEndTime().isAfter(now)) {
            throw new IllegalStateException("Cannot host an Open Game for a past booking.");
        }

        if (openGameRepository.findByBookingId(booking.getId()).isPresent()) {
            throw new IllegalStateException("An Open Game already exists for this booking.");
        }

        if (request.getHostGroupSize() >= request.getTotalSpots()) {
            throw new IllegalArgumentException(
                    "Total spots must be greater than your starting group size so at least one player can join.");
        }

        Ground ground = booking.getReservation().getGround();
        Venue venue = ground.getVenue();

        OpenGame game = new OpenGame();
        game.setBookingId(booking.getId());
        game.setTenantId(booking.getTenant().getId());
        game.setVenueId(venue.getId());
        game.setGroundId(ground.getId());
        game.setHostUserId(actorUserId);
        game.setSportId(ground.getSport().getId());
        game.setTitle(request.getTitle().trim());
        game.setDescription(trimToNull(request.getDescription()));
        game.setSkillLevel(request.getSkillLevel() != null ? request.getSkillLevel() : SkillLevel.ALL_LEVELS);
        game.setTotalSpots(request.getTotalSpots());
        game.setHostGroupSize(request.getHostGroupSize());
        game.setSpotsAvailable(request.getTotalSpots() - request.getHostGroupSize());
        game.setCostSharePaise(Math.max(0, request.getCostSharePaise()));
        game.setAutoApprove(request.isAutoApprove());
        game.setStatus(OpenGameStatus.OPEN);
        game.setStartTime(booking.getReservation().getStartTime());
        game.setEndTime(booking.getReservation().getEndTime());

        OpenGame saved = openGameRepository.save(game);

        OpenGameParticipant hostParticipant = new OpenGameParticipant();
        hostParticipant.setGameId(saved.getId());
        hostParticipant.setUserId(actorUserId);
        hostParticipant.setRole("HOST");
        hostParticipant.setGroupSize(request.getHostGroupSize());
        hostParticipant.setStatus(ParticipantStatus.CONFIRMED);
        hostParticipant.setNote("Game host");
        participantRepository.save(hostParticipant);

        return getOpenGameDetail(saved.getId(), actorUserId);
    }

    @Transactional(readOnly = true)
    public List<OpenGameSummaryResponse> listPublicGames(
            String sportFilter, String cityFilter, SkillLevel skillLevelFilter, UUID viewerUserId) {
        List<OpenGame> upcoming = openGameRepository.findUpcomingPublic(Instant.now());
        List<OpenGameSummaryResponse> summaries = buildSummaries(upcoming, viewerUserId);

        String normSport = trimToNull(sportFilter);
        String normCity = trimToNull(cityFilter);

        return summaries.stream()
                .filter(g -> normSport == null
                        || normSport.equalsIgnoreCase(g.getSportName()))
                .filter(g -> normCity == null
                        || (g.getCity() != null && g.getCity().equalsIgnoreCase(normCity)))
                .filter(g -> skillLevelFilter == null || g.getSkillLevel() == skillLevelFilter)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<OpenGameSummaryResponse> getMyGames(UUID userId) {
        List<OpenGame> games = openGameRepository.findMyGames(userId);
        return buildSummaries(games, userId);
    }

    @Transactional(readOnly = true)
    public Optional<OpenGameSummaryResponse> findSummaryByBookingId(UUID bookingId, UUID viewerUserId) {
        return openGameRepository.findByBookingId(bookingId)
                .map(game -> buildSummaries(List.of(game), viewerUserId).get(0));
    }

    @Transactional(readOnly = true)
    public OpenGameDetailResponse getOpenGameDetail(UUID gameId, UUID viewerUserId) {
        OpenGame game = openGameRepository.findById(gameId)
                .orElseThrow(() -> new ResourceNotFoundException("Open Game not found: " + gameId));

        OpenGameSummaryResponse summary = buildSummaries(List.of(game), viewerUserId).get(0);
        List<OpenGameParticipant> participants = participantRepository.findByGameIdOrderByJoinedAtAsc(gameId);

        Set<UUID> userIds = participants.stream().map(OpenGameParticipant::getUserId).collect(Collectors.toSet());
        Map<UUID, User> usersById = userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));

        boolean viewerIsHost = viewerUserId != null && game.getHostUserId().equals(viewerUserId);
        boolean viewerIsConfirmed = viewerUserId != null && participants.stream()
                .anyMatch(p -> p.getUserId().equals(viewerUserId) && p.getStatus() == ParticipantStatus.CONFIRMED);

        List<OpenGameDetailResponse.ParticipantDto> dtos = participants.stream()
                .filter(p -> p.getStatus() != ParticipantStatus.WITHDRAWN || (viewerUserId != null && p.getUserId().equals(viewerUserId)))
                .filter(p -> viewerIsHost
                        || p.getStatus() == ParticipantStatus.CONFIRMED
                        || p.getStatus() == ParticipantStatus.WAITLISTED
                        || (viewerUserId != null && p.getUserId().equals(viewerUserId)))
                .map(p -> {
                    OpenGameDetailResponse.ParticipantDto dto = new OpenGameDetailResponse.ParticipantDto();
                    dto.setParticipantId(p.getId());
                    dto.setUserId(p.getUserId());
                    User u = usersById.get(p.getUserId());
                    dto.setPlayerName(u != null ? u.getFullName() : "Player");
                    boolean canSeePhone = viewerIsHost
                            || (viewerIsConfirmed && p.getStatus() == ParticipantStatus.CONFIRMED)
                            || (viewerUserId != null && p.getUserId().equals(viewerUserId));
                    dto.setPlayerPhone(canSeePhone && u != null ? u.getPhone() : null);
                    dto.setRole(p.getRole());
                    dto.setGroupSize(p.getGroupSize());
                    dto.setStatus(p.getStatus());
                    dto.setNote(p.getNote());
                    dto.setJoinedAt(p.getJoinedAt());
                    return dto;
                })
                .toList();

        return new OpenGameDetailResponse(summary, dtos);
    }

    @Transactional
    public OpenGameDetailResponse joinOpenGame(UUID gameId, JoinOpenGameRequest request, UUID actorUserId) {
        OpenGame game = openGameRepository.findByIdForUpdate(gameId)
                .orElseThrow(() -> new ResourceNotFoundException("Open Game not found: " + gameId));

        if (game.getStatus() == OpenGameStatus.CANCELLED || game.getStatus() == OpenGameStatus.COMPLETED) {
            throw new IllegalStateException("This Open Game is no longer accepting players.");
        }
        if (!game.getEndTime().isAfter(Instant.now())) {
            throw new IllegalStateException("This Open Game has already ended.");
        }
        if (game.getHostUserId().equals(actorUserId)) {
            throw new IllegalStateException("You are already hosting this Open Game.");
        }

        int requestedSpots = Math.max(1, request.getGroupSize());
        int maxJoinable = game.getTotalSpots() - game.getHostGroupSize();
        if (requestedSpots > maxJoinable) {
            throw new IllegalArgumentException(
                    "Requested group size exceeds maximum joinable spots (" + maxJoinable + ") for this game.");
        }

        Optional<OpenGameParticipant> existingOpt = participantRepository.findByGameIdAndUserId(gameId, actorUserId);
        if (existingOpt.isPresent() && existingOpt.get().getStatus() != ParticipantStatus.WITHDRAWN
                && existingOpt.get().getStatus() != ParticipantStatus.REJECTED) {
            throw new IllegalStateException("You have already joined or requested to join this Open Game.");
        }

        OpenGameParticipant participant = existingOpt.orElseGet(OpenGameParticipant::new);
        participant.setGameId(gameId);
        participant.setUserId(actorUserId);
        participant.setRole("PLAYER");
        participant.setGroupSize(requestedSpots);
        participant.setNote(trimToNull(request.getNote()));
        participant.setJoinedAt(Instant.now());

        if (game.getSpotsAvailable() >= requestedSpots) {
            if (game.isAutoApprove()) {
                participant.setStatus(ParticipantStatus.CONFIRMED);
                int remaining = game.getSpotsAvailable() - requestedSpots;
                game.setSpotsAvailable(remaining);
                if (remaining == 0) {
                    game.setStatus(OpenGameStatus.FULL);
                }
            } else {
                participant.setStatus(ParticipantStatus.PENDING);
            }
        } else {
            participant.setStatus(ParticipantStatus.WAITLISTED);
        }

        participantRepository.save(participant);
        openGameRepository.save(game);
        return getOpenGameDetail(gameId, actorUserId);
    }

    @Transactional
    public OpenGameDetailResponse decideParticipant(
            UUID gameId, UUID participantId, ParticipantDecisionRequest decision, UUID actorUserId) {
        OpenGame game = openGameRepository.findByIdForUpdate(gameId)
                .orElseThrow(() -> new ResourceNotFoundException("Open Game not found: " + gameId));

        if (!game.getHostUserId().equals(actorUserId)) {
            throw new AccessDeniedException("Only the host can approve or reject player requests.");
        }

        OpenGameParticipant participant = participantRepository.findById(participantId)
                .orElseThrow(() -> new ResourceNotFoundException("Participant request not found: " + participantId));

        if (!participant.getGameId().equals(gameId) || "HOST".equals(participant.getRole())) {
            throw new IllegalArgumentException("Invalid participant selection for this game.");
        }

        if (decision.isApprove()) {
            if (participant.getStatus() == ParticipantStatus.CONFIRMED) {
                return getOpenGameDetail(gameId, actorUserId);
            }
            if (game.getSpotsAvailable() < participant.getGroupSize()) {
                throw new IllegalStateException("Only " + game.getSpotsAvailable() + " spots remain; cannot fit group of " + participant.getGroupSize() + ".");
            }
            participant.setStatus(ParticipantStatus.CONFIRMED);
            int remaining = game.getSpotsAvailable() - participant.getGroupSize();
            game.setSpotsAvailable(remaining);
            if (remaining == 0) {
                game.setStatus(OpenGameStatus.FULL);
            }
        } else {
            if (participant.getStatus() == ParticipantStatus.CONFIRMED) {
                int freed = game.getSpotsAvailable() + participant.getGroupSize();
                game.setSpotsAvailable(Math.min(game.getTotalSpots() - game.getHostGroupSize(), freed));
                if (game.getStatus() == OpenGameStatus.FULL && game.getSpotsAvailable() > 0) {
                    game.setStatus(OpenGameStatus.OPEN);
                }
            }
            participant.setStatus(ParticipantStatus.REJECTED);
            promoteWaitlistIfApplicable(game);
        }

        participantRepository.save(participant);
        openGameRepository.save(game);
        return getOpenGameDetail(gameId, actorUserId);
    }

    @Transactional
    public OpenGameDetailResponse withdrawFromGame(UUID gameId, UUID actorUserId) {
        OpenGame game = openGameRepository.findByIdForUpdate(gameId)
                .orElseThrow(() -> new ResourceNotFoundException("Open Game not found: " + gameId));

        OpenGameParticipant participant = participantRepository.findByGameIdAndUserId(gameId, actorUserId)
                .orElseThrow(() -> new ResourceNotFoundException("You are not a participant in this Open Game."));

        if ("HOST".equals(participant.getRole())) {
            throw new IllegalStateException("Hosts cannot withdraw. Cancel the Open Game instead.");
        }

        boolean wasConfirmed = participant.getStatus() == ParticipantStatus.CONFIRMED;
        participant.setStatus(ParticipantStatus.WITHDRAWN);
        participantRepository.save(participant);

        if (wasConfirmed) {
            int maxGuestSpots = game.getTotalSpots() - game.getHostGroupSize();
            game.setSpotsAvailable(Math.min(maxGuestSpots, game.getSpotsAvailable() + participant.getGroupSize()));
            if (game.getStatus() == OpenGameStatus.FULL && game.getSpotsAvailable() > 0) {
                game.setStatus(OpenGameStatus.OPEN);
            }
            promoteWaitlistIfApplicable(game);
        }

        openGameRepository.save(game);
        return getOpenGameDetail(gameId, actorUserId);
    }

    @Transactional
    public OpenGameDetailResponse cancelOpenGame(UUID gameId, UUID actorUserId) {
        OpenGame game = openGameRepository.findByIdForUpdate(gameId)
                .orElseThrow(() -> new ResourceNotFoundException("Open Game not found: " + gameId));

        if (!game.getHostUserId().equals(actorUserId)) {
            throw new AccessDeniedException("Only the host can cancel this Open Game.");
        }

        game.setStatus(OpenGameStatus.CANCELLED);
        openGameRepository.save(game);
        return getOpenGameDetail(gameId, actorUserId);
    }

    @Transactional(readOnly = true)
    public List<OwnerOpenGameResponse> getTenantOpenGames(UUID tenantId, UUID actorUserId) {
        tenantAccessService.requireCalendarReadAccess(actorUserId, tenantId);
        List<OpenGame> games = openGameRepository.findByTenantIdRecentAndUpcoming(
                tenantId, Instant.now().minusSeconds(24L * 3600L));
        if (games.isEmpty()) {
            return List.of();
        }

        Map<UUID, Venue> venues = venueRepository.findAllById(
                games.stream().map(OpenGame::getVenueId).collect(Collectors.toSet()))
                .stream().collect(Collectors.toMap(Venue::getId, Function.identity()));
        Map<UUID, Ground> grounds = groundRepository.findAllById(
                games.stream().map(OpenGame::getGroundId).collect(Collectors.toSet()))
                .stream().collect(Collectors.toMap(Ground::getId, Function.identity()));
        Map<UUID, Sport> sports = sportRepository.findAllById(
                games.stream().map(OpenGame::getSportId).collect(Collectors.toSet()))
                .stream().collect(Collectors.toMap(Sport::getId, Function.identity()));
        Map<UUID, User> hosts = userRepository.findAllById(
                games.stream().map(OpenGame::getHostUserId).collect(Collectors.toSet()))
                .stream().collect(Collectors.toMap(User::getId, Function.identity()));
        Map<UUID, BookingDetails> bookings = bookingDetailsRepository.findAllById(
                games.stream().map(OpenGame::getBookingId).collect(Collectors.toSet()))
                .stream().collect(Collectors.toMap(BookingDetails::getId, Function.identity()));

        return games.stream().map(game -> {
            Venue v = venues.get(game.getVenueId());
            Ground g = grounds.get(game.getGroundId());
            Sport s = sports.get(game.getSportId());
            User host = hosts.get(game.getHostUserId());
            BookingDetails b = bookings.get(game.getBookingId());

            OwnerOpenGameResponse res = new OwnerOpenGameResponse();
            res.setGameId(game.getId());
            res.setBookingId(game.getBookingId());
            res.setBookingReference(b != null ? b.getBookingReference() : null);
            res.setVenueId(game.getVenueId());
            res.setVenueName(v != null ? v.getName() : "Venue");
            res.setGroundId(game.getGroundId());
            res.setGroundName(g != null ? g.getName() : "Ground");
            res.setSportName(s != null ? s.getName() : "Sport");
            res.setTitle(game.getTitle());
            res.setSkillLevel(game.getSkillLevel());
            res.setHostName(host != null ? host.getFullName() : "Player");
            res.setHostPhone(host != null ? host.getPhone() : null);
            res.setTotalSpots(game.getTotalSpots());
            res.setConfirmedPlayers(game.getTotalSpots() - game.getSpotsAvailable());
            res.setSpotsAvailable(game.getSpotsAvailable());
            res.setStatus(game.getStatus());
            res.setStartTime(game.getStartTime());
            res.setEndTime(game.getEndTime());
            res.setTimezone(v != null ? v.getTimezone() : "Asia/Kolkata");
            return res;
        }).toList();
    }

    private void promoteWaitlistIfApplicable(OpenGame game) {
        if (!game.isAutoApprove() || game.getStatus() == OpenGameStatus.CANCELLED) {
            return;
        }
        List<OpenGameParticipant> waitlisted = participantRepository
                .findByGameIdAndStatusOrderByJoinedAtAsc(game.getId(), ParticipantStatus.WAITLISTED);
        for (OpenGameParticipant candidate : waitlisted) {
            if (game.getSpotsAvailable() >= candidate.getGroupSize()) {
                candidate.setStatus(ParticipantStatus.CONFIRMED);
                participantRepository.save(candidate);
                int remaining = game.getSpotsAvailable() - candidate.getGroupSize();
                game.setSpotsAvailable(remaining);
                if (remaining == 0) {
                    game.setStatus(OpenGameStatus.FULL);
                    break;
                }
            }
        }
    }

    private List<OpenGameSummaryResponse> buildSummaries(List<OpenGame> games, UUID viewerUserId) {
        if (games.isEmpty()) {
            return List.of();
        }

        List<UUID> gameIds = games.stream().map(OpenGame::getId).toList();
        Map<UUID, Venue> venues = venueRepository.findAllById(
                games.stream().map(OpenGame::getVenueId).collect(Collectors.toSet()))
                .stream().collect(Collectors.toMap(Venue::getId, Function.identity()));
        Map<UUID, Ground> grounds = groundRepository.findAllById(
                games.stream().map(OpenGame::getGroundId).collect(Collectors.toSet()))
                .stream().collect(Collectors.toMap(Ground::getId, Function.identity()));
        Map<UUID, Sport> sports = sportRepository.findAllById(
                games.stream().map(OpenGame::getSportId).collect(Collectors.toSet()))
                .stream().collect(Collectors.toMap(Sport::getId, Function.identity()));
        Map<UUID, User> hosts = userRepository.findAllById(
                games.stream().map(OpenGame::getHostUserId).collect(Collectors.toSet()))
                .stream().collect(Collectors.toMap(User::getId, Function.identity()));
        Map<UUID, BookingDetails> bookings = bookingDetailsRepository.findAllById(
                games.stream().map(OpenGame::getBookingId).collect(Collectors.toSet()))
                .stream().collect(Collectors.toMap(BookingDetails::getId, Function.identity()));
        Map<UUID, List<OpenGameParticipant>> participantsByGame = participantRepository.findByGameIdIn(gameIds)
                .stream().collect(Collectors.groupingBy(OpenGameParticipant::getGameId));

        return games.stream().map(game -> {
            Venue v = venues.get(game.getVenueId());
            Ground g = grounds.get(game.getGroundId());
            Sport s = sports.get(game.getSportId());
            User host = hosts.get(game.getHostUserId());
            BookingDetails b = bookings.get(game.getBookingId());
            List<OpenGameParticipant> parts = participantsByGame.getOrDefault(game.getId(), List.of());

            int confirmedSpots = parts.stream()
                    .filter(p -> p.getStatus() == ParticipantStatus.CONFIRMED)
                    .mapToInt(OpenGameParticipant::getGroupSize)
                    .sum();
            int pendingCount = (int) parts.stream()
                    .filter(p -> p.getStatus() == ParticipantStatus.PENDING)
                    .count();
            int waitlistCount = (int) parts.stream()
                    .filter(p -> p.getStatus() == ParticipantStatus.WAITLISTED)
                    .count();

            OpenGameParticipant viewerPart = viewerUserId == null ? null : parts.stream()
                    .filter(p -> p.getUserId().equals(viewerUserId) && p.getStatus() != ParticipantStatus.WITHDRAWN)
                    .findFirst().orElse(null);

            OpenGameSummaryResponse res = new OpenGameSummaryResponse();
            res.setGameId(game.getId());
            res.setBookingId(game.getBookingId());
            res.setBookingReference(b != null ? b.getBookingReference() : null);
            res.setVenueId(game.getVenueId());
            res.setVenueName(v != null ? v.getName() : "Venue");
            res.setCity(v != null ? v.getCity() : null);
            res.setGroundId(game.getGroundId());
            res.setGroundName(g != null ? g.getName() : "Ground");
            res.setSportName(s != null ? s.getName() : "Sport");
            res.setTitle(game.getTitle());
            res.setDescription(game.getDescription());
            res.setSkillLevel(game.getSkillLevel());
            res.setTotalSpots(game.getTotalSpots());
            res.setHostGroupSize(game.getHostGroupSize());
            res.setSpotsAvailable(game.getSpotsAvailable());
            res.setConfirmedCount(confirmedSpots > 0 ? confirmedSpots : (game.getTotalSpots() - game.getSpotsAvailable()));
            res.setPendingCount(pendingCount);
            res.setWaitlistCount(waitlistCount);
            res.setCostSharePaise(game.getCostSharePaise());
            res.setCostShareDisplay(game.getCostSharePaise() == 0
                    ? "Free / Host covered"
                    : "₹" + (game.getCostSharePaise() / 100));
            res.setAutoApprove(game.isAutoApprove());
            res.setStatus(game.getStatus());
            res.setStartTime(game.getStartTime());
            res.setEndTime(game.getEndTime());
            res.setTimezone(v != null ? v.getTimezone() : "Asia/Kolkata");
            res.setHostUserId(game.getHostUserId());
            res.setHostName(host != null ? host.getFullName() : "Host");
            if (viewerPart != null) {
                res.setMyStatus(viewerPart.getStatus());
                res.setMyRole(viewerPart.getRole());
                res.setMyGroupSize(viewerPart.getGroupSize());
            }
            return res;
        }).toList();
    }

    private String trimToNull(String val) {
        if (val == null) return null;
        String trimmed = val.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
