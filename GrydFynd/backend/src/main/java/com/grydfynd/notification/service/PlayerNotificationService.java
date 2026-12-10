package com.grydfynd.notification.service;

import com.grydfynd.booking.entity.BookingDetails;
import com.grydfynd.booking.repository.BookingDetailsRepository;
import com.grydfynd.booking.service.CancellationPolicyService;
import com.grydfynd.calendar.realtime.CalendarChangeType;
import com.grydfynd.calendar.realtime.CalendarChangedEvent;
import com.grydfynd.common.exception.ResourceNotFoundException;
import com.grydfynd.notification.dto.NotificationResponse;
import com.grydfynd.notification.dto.NotificationSummaryResponse;
import com.grydfynd.notification.entity.Notification;
import com.grydfynd.notification.enums.NotificationCategory;
import com.grydfynd.notification.repository.NotificationRepository;
import com.grydfynd.opengame.entity.OpenGame;
import com.grydfynd.opengame.entity.OpenGameParticipant;
import com.grydfynd.opengame.enums.ParticipantStatus;
import com.grydfynd.opengame.repository.OpenGameParticipantRepository;
import com.grydfynd.opengame.repository.OpenGameRepository;
import com.grydfynd.payment.entity.Refund;
import com.grydfynd.payment.repository.RefundRepository;
import com.grydfynd.venue.entity.Venue;
import com.grydfynd.venue.repository.VenueRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class PlayerNotificationService {

    private static final Logger log = LoggerFactory.getLogger(PlayerNotificationService.class);
    private static final long REMINDER_HORIZON_HOURS = 72L;

    private final NotificationRepository notificationRepository;
    private final BookingDetailsRepository bookingDetailsRepository;
    private final OpenGameRepository openGameRepository;
    private final OpenGameParticipantRepository participantRepository;
    private final VenueRepository venueRepository;
    private final RefundRepository refundRepository;
    private final CancellationPolicyService cancellationPolicyService;

    public PlayerNotificationService(
            NotificationRepository notificationRepository,
            BookingDetailsRepository bookingDetailsRepository,
            OpenGameRepository openGameRepository,
            OpenGameParticipantRepository participantRepository,
            VenueRepository venueRepository,
            RefundRepository refundRepository,
            CancellationPolicyService cancellationPolicyService) {
        this.notificationRepository = notificationRepository;
        this.bookingDetailsRepository = bookingDetailsRepository;
        this.openGameRepository = openGameRepository;
        this.participantRepository = participantRepository;
        this.venueRepository = venueRepository;
        this.refundRepository = refundRepository;
        this.cancellationPolicyService = cancellationPolicyService;
    }

    @Transactional
    public NotificationSummaryResponse getMyNotifications(UUID userId) {
        syncUpcomingRemindersForUser(userId);
        List<Notification> items = notificationRepository.findTop50ByUserIdOrderByCreatedAtDesc(userId);
        long unread = notificationRepository.countByUserIdAndReadFalse(userId);
        return new NotificationSummaryResponse(unread, items.stream().map(this::toDto).toList());
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(UUID userId) {
        return notificationRepository.countByUserIdAndReadFalse(userId);
    }

    @Transactional
    public NotificationResponse markAsRead(UUID notificationId, UUID userId) {
        Notification n = notificationRepository.findByIdAndUserId(notificationId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        n.setRead(true);
        return toDto(notificationRepository.save(n));
    }

    @Transactional
    public void markAllRead(UUID userId) {
        notificationRepository.markAllReadByUserId(userId);
    }

    @Transactional
    public NotificationResponse confirmAttendanceFromNotification(UUID notificationId, UUID userId) {
        Notification n = notificationRepository.findByIdAndUserId(notificationId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));

        Instant now = Instant.now();
        n.setAttendanceResponse("COMING");
        n.setRespondedAt(now);
        n.setRead(true);
        Notification saved = notificationRepository.save(n);

        if (n.getBookingId() != null) {
            bookingDetailsRepository.findById(n.getBookingId()).ifPresent(booking -> {
                if (booking.getCustomer() != null && booking.getCustomer().getId().equals(userId)) {
                    booking.setAttendanceStatus("CONFIRMED_COMING");
                    booking.setAttendanceConfirmedAt(now);
                    booking.setUpdatedAt(now);
                    bookingDetailsRepository.save(booking);
                }
            });
        }

        return toDto(saved);
    }

    @Transactional
    public void createSimple(
            UUID userId,
            NotificationCategory category,
            String title,
            String message,
            UUID bookingId,
            UUID openGameId,
            String actionUrl,
            boolean requiresAttendanceResponse,
            String dedupKey) {
        if (userId == null) return;
        if (dedupKey != null && notificationRepository.existsByDedupKey(dedupKey)) {
            return;
        }
        Notification n = new Notification();
        n.setUserId(userId);
        n.setCategory(category);
        n.setTitle(title.length() > 160 ? title.substring(0, 160) : title);
        n.setMessage(message);
        n.setBookingId(bookingId);
        n.setOpenGameId(openGameId);
        n.setActionUrl(actionUrl);
        n.setRequiresAttendanceResponse(requiresAttendanceResponse);
        n.setDedupKey(dedupKey);
        notificationRepository.save(n);
    }

    @Scheduled(fixedDelay = 60000L, initialDelay = 15000L)
    @Transactional
    public void sweepUpcomingReminders() {
        try {
            Instant now = Instant.now();
            Instant horizon = now.plus(Duration.ofHours(REMINDER_HORIZON_HOURS));

            List<BookingDetails> upcomingBookings =
                    bookingDetailsRepository.findAllUpcomingConfirmedForReminders(now, horizon);
            for (BookingDetails b : upcomingBookings) {
                createBookingReminderIfNeeded(b, now);
            }

            List<OpenGame> upcomingGames = openGameRepository.findUpcomingWithinWindow(now, horizon);
            for (OpenGame g : upcomingGames) {
                List<OpenGameParticipant> parts = participantRepository
                        .findByGameIdOrderByJoinedAtAsc(g.getId())
                        .stream()
                        .filter(p -> p.getStatus() == ParticipantStatus.CONFIRMED)
                        .toList();
                createOpenGameRemindersIfNeeded(g, parts, now);
            }
        } catch (Exception ex) {
            log.warn("Notification reminder sweep encountered issue: {}", ex.getMessage());
        }
    }

    @Transactional
    public void syncUpcomingRemindersForUser(UUID userId) {
        Instant now = Instant.now();
        Instant horizon = now.plus(Duration.ofHours(REMINDER_HORIZON_HOURS));

        List<BookingDetails> userBookings =
                bookingDetailsRepository.findUpcomingConfirmedByCustomerId(userId, now, horizon);
        for (BookingDetails b : userBookings) {
            createBookingReminderIfNeeded(b, now);
        }

        List<OpenGame> userGames = openGameRepository.findMyGames(userId);
        for (OpenGame g : userGames) {
            if (g.getStartTime().isAfter(now) && !g.getStartTime().isAfter(horizon)
                    && g.getStatus().name().matches("OPEN|FULL|CLOSED")) {
                participantRepository.findByGameIdAndUserId(g.getId(), userId)
                        .filter(p -> p.getStatus() == ParticipantStatus.CONFIRMED)
                        .ifPresent(p -> createOpenGameRemindersIfNeeded(g, List.of(p), now));
            }
        }
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onCalendarChanged(CalendarChangedEvent event) {
        if (event.reservationId() == null) return;
        bookingDetailsRepository.findByReservationIdWithFullDetails(event.reservationId()).ifPresent(booking -> {
            if (booking.getCustomer() == null) return;
            UUID userId = booking.getCustomer().getId();
            String venueName = booking.getReservation().getGround().getVenue().getName();
            String groundName = booking.getReservation().getGround().getName();
            String tz = booking.getReservation().getGround().getVenue().getTimezone();
            String slotWindow = formatWhen(booking.getReservation().getStartTime(), tz);

            if (event.type() == CalendarChangeType.BOOKING_CONFIRMED) {
                createSimple(
                        userId,
                        NotificationCategory.BOOKING_CONFIRMED,
                        "Booking Confirmed — " + venueName,
                        "Your booking " + booking.getBookingReference() + " for " + groundName
                                + " on " + slotWindow + " is confirmed.",
                        booking.getId(),
                        null,
                        "/bookings/" + booking.getId(),
                        false,
                        "CONFIRMED:BOOKING:" + booking.getId()
                );
                if (booking.getReservation().getStartTime().isAfter(Instant.now())
                        && !booking.getReservation().getStartTime().isAfter(Instant.now().plus(Duration.ofHours(REMINDER_HORIZON_HOURS)))) {
                    createBookingReminderIfNeeded(booking, Instant.now());
                }
            } else if (event.type() == CalendarChangeType.BOOKING_CANCELLED) {
                List<Refund> refunds = refundRepository.findAllByBookingIdWithDetailsOrderByCreatedAtAsc(booking.getId());
                int refundTotal = refunds.stream().mapToInt(Refund::getAmountPaise).sum();
                String refundNote = refundTotal > 0
                        ? " A refund of ₹" + String.format("%,d", refundTotal / 100) + " has been initiated per cancellation policy."
                        : " No refundable online payment applied for this cancellation.";
                createSimple(
                        userId,
                        NotificationCategory.BOOKING_CANCELLED,
                        "Booking Cancelled — " + booking.getBookingReference(),
                        "Your reservation at " + venueName + " (" + slotWindow + ") was cancelled." + refundNote,
                        booking.getId(),
                        null,
                        "/bookings/" + booking.getId(),
                        false,
                        "CANCELLED:BOOKING:" + booking.getId()
                );
            }
        });
    }

    private void createBookingReminderIfNeeded(BookingDetails b, Instant now) {
        if (b.getCustomer() == null) return;
        String dedup = "REMINDER:BOOKING:" + b.getId();
        if (notificationRepository.existsByDedupKey(dedup)) {
            return;
        }
        String venueName = b.getReservation().getGround().getVenue().getName();
        String groundName = b.getReservation().getGround().getName();
        String tz = b.getReservation().getGround().getVenue().getTimezone();
        String when = formatWhen(b.getReservation().getStartTime(), tz);
        long hoursUntil = Math.max(0, Duration.between(now, b.getReservation().getStartTime()).toHours());

        String policyNote = buildPolicyWindowMessage(b, hoursUntil);
        createSimple(
                b.getCustomer().getId(),
                NotificationCategory.BOOKING_REMINDER,
                "Upcoming Slot Reminder — " + venueName,
                "Your slot at " + groundName + " (" + when + ", Ref " + b.getBookingReference()
                        + ") starts in ~" + Math.max(1, hoursUntil) + " hrs. " + policyNote
                        + " Confirm below if you are coming, or cancel early to protect your refund eligibility.",
                b.getId(),
                null,
                "/bookings/" + b.getId(),
                !"CONFIRMED_COMING".equals(b.getAttendanceStatus()),
                dedup
        );
    }

    private void createOpenGameRemindersIfNeeded(OpenGame g, List<OpenGameParticipant> confirmedParts, Instant now) {
        String venueName = venueRepository.findById(g.getVenueId()).map(Venue::getName).orElse("Venue");
        String tz = venueRepository.findById(g.getVenueId()).map(Venue::getTimezone).orElse("Asia/Kolkata");
        String when = formatWhen(g.getStartTime(), tz);
        long hoursUntil = Math.max(1, Duration.between(now, g.getStartTime()).toHours());

        for (OpenGameParticipant p : confirmedParts) {
            String dedup = "REMINDER:OG:" + g.getId() + ":" + p.getUserId();
            if (!notificationRepository.existsByDedupKey(dedup)) {
                createSimple(
                        p.getUserId(),
                        NotificationCategory.OPEN_GAME_REMINDER,
                        "Match Reminder — " + g.getTitle(),
                        "Your Open Game at " + venueName + " (" + when + ") starts in ~" + hoursUntil
                                + " hrs (" + (g.getTotalSpots() - g.getSpotsAvailable()) + "/" + g.getTotalSpots()
                                + " players confirmed). Confirm your arrival or leave early so another player can take your spot.",
                        null,
                        g.getId(),
                        "/open-games/" + g.getId(),
                        true,
                        dedup
                );
            }
        }
    }

    private String buildPolicyWindowMessage(BookingDetails b, long hoursUntil) {
        try {
            CancellationPolicyService.EffectivePolicy p = cancellationPolicyService.resolveEffectivePolicy(b);
            if (hoursUntil >= p.tier1MinHours()) {
                return "Currently in the full-refund window (" + (p.tier1RefundBps() / 100) + "% eligible if cancelled before "
                        + p.tier1MinHours() + " hrs prior).";
            } else if (hoursUntil >= p.tier2MinHours()) {
                return "Currently in the partial-refund window (" + (p.tier2RefundBps() / 100) + "% eligible before "
                        + p.tier2MinHours() + " hrs prior).";
            }
            return "Inside " + p.tier2MinHours() + "-hour window (" + (p.tier3RefundBps() / 100) + "% cancellation refund tier).";
        } catch (Exception ignored) {
            return "";
        }
    }

    private String formatWhen(Instant ts, String tz) {
        ZoneId zone = ZoneId.of(tz != null && !tz.isBlank() ? tz : "Asia/Kolkata");
        return DateTimeFormatter.ofPattern("EEE, d MMM · h:mm a", Locale.ENGLISH)
                .withZone(zone)
                .format(ts);
    }

    private NotificationResponse toDto(Notification n) {
        NotificationResponse dto = new NotificationResponse();
        dto.setNotificationId(n.getId());
        dto.setCategory(n.getCategory());
        dto.setTitle(n.getTitle());
        dto.setMessage(n.getMessage());
        dto.setBookingId(n.getBookingId());
        dto.setOpenGameId(n.getOpenGameId());
        dto.setActionUrl(n.getActionUrl());
        dto.setRead(n.isRead());
        dto.setRequiresAttendanceResponse(n.isRequiresAttendanceResponse());
        dto.setAttendanceResponse(n.getAttendanceResponse());
        dto.setRespondedAt(n.getRespondedAt());
        dto.setCreatedAt(n.getCreatedAt());
        return dto;
    }
}
