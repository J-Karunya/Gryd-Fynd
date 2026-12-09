package com.grydfynd.discovery.service;

import com.grydfynd.common.exception.ResourceNotFoundException;
import com.grydfynd.discovery.dto.*;
import com.grydfynd.discovery.enums.SortMode;
import com.grydfynd.discovery.repository.VenueDiscoveryRepository;
import com.grydfynd.discovery.repository.VenueDiscoveryRepository.CandidateGround;
import com.grydfynd.inventory.entity.InventoryReservation;
import com.grydfynd.inventory.enums.ReservationStatus;
import com.grydfynd.inventory.repository.InventoryReservationRepository;
import com.grydfynd.inventory.service.PricingCalculationService;
import com.grydfynd.venue.dto.AmenityResponse;
import com.grydfynd.venue.dto.SportResponse;
import com.grydfynd.venue.entity.OperatingHours;
import com.grydfynd.venue.entity.PricingRule;
import com.grydfynd.venue.repository.AmenityRepository;
import com.grydfynd.venue.repository.OperatingHoursRepository;
import com.grydfynd.venue.repository.PricingRuleRepository;
import com.grydfynd.venue.repository.SportRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class DiscoveryService {

    private static final Logger log = LoggerFactory.getLogger(DiscoveryService.class);
    private static final DateTimeFormatter SLOT_TIME_FMT = DateTimeFormatter.ofPattern("h:mm a", Locale.ENGLISH);

    private static final List<ReservationStatus> BLOCKING_STATUSES = List.of(
            ReservationStatus.HELD,
            ReservationStatus.PAYMENT_PENDING,
            ReservationStatus.CONFIRMED,
            ReservationStatus.MAINTENANCE
    );

    private final VenueDiscoveryRepository discoveryRepository;
    private final SportRepository sportRepository;
    private final AmenityRepository amenityRepository;
    private final OperatingHoursRepository operatingHoursRepository;
    private final PricingRuleRepository pricingRuleRepository;
    private final InventoryReservationRepository reservationRepository;
    private final PricingCalculationService pricingCalculationService;

    public DiscoveryService(VenueDiscoveryRepository discoveryRepository,
                            SportRepository sportRepository,
                            AmenityRepository amenityRepository,
                            OperatingHoursRepository operatingHoursRepository,
                            PricingRuleRepository pricingRuleRepository,
                            InventoryReservationRepository reservationRepository,
                            PricingCalculationService pricingCalculationService) {
        this.discoveryRepository = discoveryRepository;
        this.sportRepository = sportRepository;
        this.amenityRepository = amenityRepository;
        this.operatingHoursRepository = operatingHoursRepository;
        this.pricingRuleRepository = pricingRuleRepository;
        this.reservationRepository = reservationRepository;
        this.pricingCalculationService = pricingCalculationService;
    }

    private record TimeWindow(LocalTime start, LocalTime end) {}
    private record GroundMatch(int minPricePaise, int maxPricePaise, int matchingSlotCount, List<TimeWindow> windows) {}

    /**
     * Searches publicly discoverable venues.
     * Supports general metadata search, date/window availability search, and slot-level price matching.
     */
    @Transactional(readOnly = true)
    public DiscoveryPageResponse searchVenues(VenueSearchRequest req) {
        validateRequest(req);

        log.debug("Discovery search: q={}, city={}, sport={}, hasLocation={}, availabilityAware={}, hasPriceFilter={}, page={}, size={}",
                req.getQ(), req.getCity(), req.getSport(), req.hasLocation(), req.isAvailabilityAware(), req.hasPriceFilter(), req.getPage(), req.getSize());

        if (req.isAvailabilityAware()) {
            return searchVenuesAvailabilityAware(req);
        }

        if (req.hasPriceFilter()) {
            return searchVenuesPriceAware(req);
        }

        List<VenueSummaryDto> venues = discoveryRepository.searchVenues(req);
        long total = discoveryRepository.countVenues(req);
        return new DiscoveryPageResponse(venues, req.getPage(), req.getSize(), total, "GENERAL");
    }

    private DiscoveryPageResponse searchVenuesAvailabilityAware(VenueSearchRequest req) {
        LocalDate date = LocalDate.parse(req.getDate().trim());
        boolean hasExplicitWindow = req.hasTimeWindow();
        LocalTime reqStart = hasExplicitWindow ? LocalTime.parse(req.getStartTime().trim()) : null;
        LocalTime reqEnd = hasExplicitWindow ? LocalTime.parse(req.getEndTime().trim()) : null;

        List<CandidateGround> candidates = discoveryRepository.findCandidateGrounds(req);
        if (candidates.isEmpty()) {
            return new DiscoveryPageResponse(Collections.emptyList(), req.getPage(), req.getSize(), 0L, "AVAILABILITY_AWARE");
        }

        List<UUID> candidateVenueIds = candidates.stream().map(CandidateGround::venueId).distinct().toList();
        List<UUID> candidateGroundIds = candidates.stream().map(CandidateGround::groundId).distinct().toList();

        Instant minWindowStart = Instant.MAX;
        Instant maxWindowEnd = Instant.MIN;
        for (CandidateGround cg : candidates) {
            ZoneId zoneId = ZoneId.of(cg.timezone());
            Instant s = hasExplicitWindow
                    ? date.atTime(reqStart).atZone(zoneId).toInstant()
                    : date.atStartOfDay(zoneId).toInstant();
            Instant e = hasExplicitWindow
                    ? date.atTime(reqEnd).atZone(zoneId).toInstant()
                    : date.plusDays(1).atStartOfDay(zoneId).toInstant();
            if (s.isBefore(minWindowStart)) minWindowStart = s;
            if (e.isAfter(maxWindowEnd)) maxWindowEnd = e;
        }

        Map<UUID, List<OperatingHours>> ohByVenue = operatingHoursRepository.findAllByVenueIdIn(candidateVenueIds)
                .stream().collect(Collectors.groupingBy(oh -> oh.getVenue().getId()));
        Map<UUID, List<PricingRule>> rulesByGround = pricingRuleRepository.findAllActiveByGroundIdIn(candidateGroundIds)
                .stream().collect(Collectors.groupingBy(pr -> pr.getGround().getId()));
        Map<UUID, List<InventoryReservation>> reservationsByGround = reservationRepository
                .findBlockingReservationsForGrounds(candidateGroundIds, BLOCKING_STATUSES, minWindowStart, maxWindowEnd)
                .stream().collect(Collectors.groupingBy(r -> r.getGround().getId()));

        Instant now = Instant.now();
        int dayOfWeek = date.getDayOfWeek().getValue();
        Map<UUID, List<GroundMatch>> matchesByVenue = new LinkedHashMap<>();

        for (CandidateGround cg : candidates) {
            Optional<GroundMatch> matchOpt = hasExplicitWindow
                    ? evaluateFixedWindowAvailability(
                            cg, date, reqStart, reqEnd, dayOfWeek, now,
                            ohByVenue.getOrDefault(cg.venueId(), Collections.emptyList()),
                            rulesByGround.getOrDefault(cg.groundId(), Collections.emptyList()),
                            reservationsByGround.getOrDefault(cg.groundId(), Collections.emptyList()),
                            req.getMinPricePaise(),
                            req.getMaxPricePaise())
                    : evaluateFullDayAvailability(
                            cg, date, dayOfWeek, now,
                            ohByVenue.getOrDefault(cg.venueId(), Collections.emptyList()),
                            rulesByGround.getOrDefault(cg.groundId(), Collections.emptyList()),
                            reservationsByGround.getOrDefault(cg.groundId(), Collections.emptyList()),
                            req.getMinPricePaise(),
                            req.getMaxPricePaise());

            matchOpt.ifPresent(m -> matchesByVenue.computeIfAbsent(cg.venueId(), k -> new ArrayList<>()).add(m));
        }

        if (matchesByVenue.isEmpty()) {
            return new DiscoveryPageResponse(Collections.emptyList(), req.getPage(), req.getSize(), 0L, "AVAILABILITY_AWARE");
        }

        List<UUID> matchingVenueIds = new ArrayList<>(matchesByVenue.keySet());
        List<VenueSummaryDto> summaries = discoveryRepository.findVenueSummariesByIds(matchingVenueIds, req);

        for (VenueSummaryDto dto : summaries) {
            List<GroundMatch> groundMatches = matchesByVenue.get(dto.getVenueId());
            if (groundMatches != null && !groundMatches.isEmpty()) {
                applyGroundMatchesToSummary(dto, groundMatches, req.hasPriceFilter(), hasExplicitWindow, reqStart, reqEnd);
            }
        }

        sortSummaries(summaries, req.getSort(), req.hasLocation());

        long total = summaries.size();
        int fromIndex = Math.min(req.getPage() * req.getSize(), summaries.size());
        int toIndex = Math.min(fromIndex + req.getSize(), summaries.size());
        return new DiscoveryPageResponse(summaries.subList(fromIndex, toIndex), req.getPage(), req.getSize(), total, "AVAILABILITY_AWARE");
    }

    /**
     * Evaluates slot-level pricing across operating schedules when price filter is active without a date.
     * Ensures venues without any slot matching [minPricePaise, maxPricePaise] are excluded,
     * and surfaces the exact slot timings where that price applies.
     */
    private DiscoveryPageResponse searchVenuesPriceAware(VenueSearchRequest req) {
        List<CandidateGround> candidates = discoveryRepository.findCandidateGrounds(req);
        if (candidates.isEmpty()) {
            return new DiscoveryPageResponse(Collections.emptyList(), req.getPage(), req.getSize(), 0L, "GENERAL");
        }

        List<UUID> candidateVenueIds = candidates.stream().map(CandidateGround::venueId).distinct().toList();
        List<UUID> candidateGroundIds = candidates.stream().map(CandidateGround::groundId).distinct().toList();

        Map<UUID, List<OperatingHours>> ohByVenue = operatingHoursRepository.findAllByVenueIdIn(candidateVenueIds)
                .stream().collect(Collectors.groupingBy(oh -> oh.getVenue().getId()));
        Map<UUID, List<PricingRule>> rulesByGround = pricingRuleRepository.findAllActiveByGroundIdIn(candidateGroundIds)
                .stream().collect(Collectors.groupingBy(pr -> pr.getGround().getId()));

        Map<UUID, List<GroundMatch>> matchesByVenue = new LinkedHashMap<>();

        for (CandidateGround cg : candidates) {
            ZoneId zoneId = ZoneId.of(cg.timezone());
            LocalDate tomorrow = LocalDate.now(zoneId).plusDays(1);
            // Evaluate tomorrow (or next weekday/weekend if rules vary) without blocking past-today slots
            Optional<GroundMatch> matchOpt = evaluateSchedulePriceSlots(
                    cg, tomorrow,
                    ohByVenue.getOrDefault(cg.venueId(), Collections.emptyList()),
                    rulesByGround.getOrDefault(cg.groundId(), Collections.emptyList()),
                    req.getMinPricePaise(),
                    req.getMaxPricePaise()
            );
            if (matchOpt.isEmpty()) {
                // Also check upcoming Saturday in case only weekend pricing matches
                LocalDate nextSaturday = tomorrow.with(java.time.temporal.TemporalAdjusters.nextOrSame(DayOfWeek.SATURDAY));
                if (!nextSaturday.equals(tomorrow)) {
                    matchOpt = evaluateSchedulePriceSlots(
                            cg, nextSaturday,
                            ohByVenue.getOrDefault(cg.venueId(), Collections.emptyList()),
                            rulesByGround.getOrDefault(cg.groundId(), Collections.emptyList()),
                            req.getMinPricePaise(),
                            req.getMaxPricePaise()
                    );
                }
            }
            matchOpt.ifPresent(m -> matchesByVenue.computeIfAbsent(cg.venueId(), k -> new ArrayList<>()).add(m));
        }

        if (matchesByVenue.isEmpty()) {
            return new DiscoveryPageResponse(Collections.emptyList(), req.getPage(), req.getSize(), 0L, "GENERAL");
        }

        List<UUID> matchingVenueIds = new ArrayList<>(matchesByVenue.keySet());
        List<VenueSummaryDto> summaries = discoveryRepository.findVenueSummariesByIds(matchingVenueIds, req);

        for (VenueSummaryDto dto : summaries) {
            List<GroundMatch> groundMatches = matchesByVenue.get(dto.getVenueId());
            if (groundMatches != null && !groundMatches.isEmpty()) {
                applyGroundMatchesToSummary(dto, groundMatches, true, false, null, null);
            }
        }

        sortSummaries(summaries, req.getSort(), req.hasLocation());

        long total = summaries.size();
        int fromIndex = Math.min(req.getPage() * req.getSize(), summaries.size());
        int toIndex = Math.min(fromIndex + req.getSize(), summaries.size());
        return new DiscoveryPageResponse(summaries.subList(fromIndex, toIndex), req.getPage(), req.getSize(), total, "GENERAL");
    }

    private Optional<GroundMatch> evaluateFixedWindowAvailability(
            CandidateGround cg,
            LocalDate date,
            LocalTime reqStart,
            LocalTime reqEnd,
            int dayOfWeek,
            Instant now,
            List<OperatingHours> venueOhList,
            List<PricingRule> rules,
            List<InventoryReservation> blockingReservations,
            Integer minPricePaise,
            Integer maxPricePaise) {

        Optional<OperatingHours> ohOpt = resolveOperatingHours(venueOhList, cg.groundId(), dayOfWeek);
        if (ohOpt.isEmpty() || ohOpt.get().isClosed()) {
            return Optional.empty();
        }

        OperatingHours oh = ohOpt.get();
        if (reqStart.isBefore(oh.getOpenTime()) || reqEnd.isAfter(oh.getCloseTime())) {
            return Optional.empty();
        }

        int slotMinutes = cg.slotDurationMinutes();
        long openOffsetMinutes = Duration.between(oh.getOpenTime(), reqStart).toMinutes();
        long requestedMinutes = Duration.between(reqStart, reqEnd).toMinutes();
        if (openOffsetMinutes < 0 || openOffsetMinutes % slotMinutes != 0
                || requestedMinutes <= 0 || requestedMinutes % slotMinutes != 0) {
            return Optional.empty();
        }

        ZoneId zoneId = ZoneId.of(cg.timezone());
        ZonedDateTime cursor = date.atTime(reqStart).atZone(zoneId);
        ZonedDateTime endZdt = date.atTime(reqEnd).atZone(zoneId);
        int minSlotPrice = Integer.MAX_VALUE;
        int maxSlotPrice = Integer.MIN_VALUE;
        int slotCount = 0;

        while (cursor.isBefore(endZdt)) {
            ZonedDateTime slotEnd = cursor.plusMinutes(slotMinutes);
            Instant slotStartInst = cursor.toInstant();
            Instant slotEndInst = slotEnd.toInstant();

            if (slotStartInst.isBefore(now)) {
                return Optional.empty();
            }

            boolean blocked = blockingReservations.stream().anyMatch(r ->
                    r.getStartTime().isBefore(slotEndInst) && r.getEndTime().isAfter(slotStartInst)
            );
            if (blocked) {
                return Optional.empty();
            }

            Optional<Integer> priceOpt = pricingCalculationService.calculatePrice(rules, cursor);
            if (priceOpt.isEmpty()) {
                return Optional.empty();
            }
            int price = priceOpt.get();
            if (!matchesPriceBounds(price, minPricePaise, maxPricePaise)) {
                return Optional.empty();
            }
            minSlotPrice = Math.min(minSlotPrice, price);
            maxSlotPrice = Math.max(maxSlotPrice, price);
            slotCount++;

            cursor = slotEnd;
        }

        if (slotCount == 0) return Optional.empty();
        return Optional.of(new GroundMatch(minSlotPrice, maxSlotPrice, slotCount, List.of(new TimeWindow(reqStart, reqEnd))));
    }

    private Optional<GroundMatch> evaluateFullDayAvailability(
            CandidateGround cg,
            LocalDate date,
            int dayOfWeek,
            Instant now,
            List<OperatingHours> venueOhList,
            List<PricingRule> rules,
            List<InventoryReservation> blockingReservations,
            Integer minPricePaise,
            Integer maxPricePaise) {

        Optional<OperatingHours> ohOpt = resolveOperatingHours(venueOhList, cg.groundId(), dayOfWeek);
        if (ohOpt.isEmpty() || ohOpt.get().isClosed()) {
            return Optional.empty();
        }

        OperatingHours oh = ohOpt.get();
        int slotMinutes = cg.slotDurationMinutes();
        ZoneId zoneId = ZoneId.of(cg.timezone());
        ZonedDateTime cursor = date.atTime(oh.getOpenTime()).atZone(zoneId);
        ZonedDateTime closeZdt = date.atTime(oh.getCloseTime()).atZone(zoneId);

        int minSlotPrice = Integer.MAX_VALUE;
        int maxSlotPrice = Integer.MIN_VALUE;
        int slotCount = 0;
        List<TimeWindow> matchingWindows = new ArrayList<>();

        while (!cursor.plusMinutes(slotMinutes).isAfter(closeZdt)) {
            ZonedDateTime slotEnd = cursor.plusMinutes(slotMinutes);
            Instant slotStartInst = cursor.toInstant();
            Instant slotEndInst = slotEnd.toInstant();

            if (!slotStartInst.isBefore(now)) {
                boolean blocked = blockingReservations.stream().anyMatch(r ->
                        r.getStartTime().isBefore(slotEndInst) && r.getEndTime().isAfter(slotStartInst)
                );
                if (!blocked) {
                    Optional<Integer> priceOpt = pricingCalculationService.calculatePrice(rules, cursor);
                    if (priceOpt.isPresent() && matchesPriceBounds(priceOpt.get(), minPricePaise, maxPricePaise)) {
                        int price = priceOpt.get();
                        minSlotPrice = Math.min(minSlotPrice, price);
                        maxSlotPrice = Math.max(maxSlotPrice, price);
                        slotCount++;
                        matchingWindows.add(new TimeWindow(cursor.toLocalTime(), slotEnd.toLocalTime()));
                    }
                }
            }
            cursor = slotEnd;
        }

        if (slotCount == 0) return Optional.empty();
        return Optional.of(new GroundMatch(minSlotPrice, maxSlotPrice, slotCount, mergeAdjacentWindows(matchingWindows)));
    }

    private Optional<GroundMatch> evaluateSchedulePriceSlots(
            CandidateGround cg,
            LocalDate referenceDate,
            List<OperatingHours> venueOhList,
            List<PricingRule> rules,
            Integer minPricePaise,
            Integer maxPricePaise) {

        int dayOfWeek = referenceDate.getDayOfWeek().getValue();
        Optional<OperatingHours> ohOpt = resolveOperatingHours(venueOhList, cg.groundId(), dayOfWeek);
        if (ohOpt.isEmpty() || ohOpt.get().isClosed()) {
            return Optional.empty();
        }

        OperatingHours oh = ohOpt.get();
        int slotMinutes = cg.slotDurationMinutes();
        ZoneId zoneId = ZoneId.of(cg.timezone());
        ZonedDateTime cursor = referenceDate.atTime(oh.getOpenTime()).atZone(zoneId);
        ZonedDateTime closeZdt = referenceDate.atTime(oh.getCloseTime()).atZone(zoneId);

        int minSlotPrice = Integer.MAX_VALUE;
        int maxSlotPrice = Integer.MIN_VALUE;
        int slotCount = 0;
        List<TimeWindow> matchingWindows = new ArrayList<>();

        while (!cursor.plusMinutes(slotMinutes).isAfter(closeZdt)) {
            ZonedDateTime slotEnd = cursor.plusMinutes(slotMinutes);
            Optional<Integer> priceOpt = pricingCalculationService.calculatePrice(rules, cursor);
            if (priceOpt.isPresent() && matchesPriceBounds(priceOpt.get(), minPricePaise, maxPricePaise)) {
                int price = priceOpt.get();
                minSlotPrice = Math.min(minSlotPrice, price);
                maxSlotPrice = Math.max(maxSlotPrice, price);
                slotCount++;
                matchingWindows.add(new TimeWindow(cursor.toLocalTime(), slotEnd.toLocalTime()));
            }
            cursor = slotEnd;
        }

        if (slotCount == 0) return Optional.empty();
        return Optional.of(new GroundMatch(minSlotPrice, maxSlotPrice, slotCount, mergeAdjacentWindows(matchingWindows)));
    }

    private Optional<OperatingHours> resolveOperatingHours(List<OperatingHours> venueOhList, UUID groundId, int dayOfWeek) {
        Optional<OperatingHours> ohOpt = venueOhList.stream()
                .filter(oh -> oh.getGround() != null && oh.getGround().getId().equals(groundId) && oh.getDayOfWeek() == dayOfWeek)
                .findFirst();
        if (ohOpt.isEmpty()) {
            ohOpt = venueOhList.stream()
                    .filter(oh -> oh.getGround() == null && oh.getDayOfWeek() == dayOfWeek)
                    .findFirst();
        }
        return ohOpt;
    }

    private boolean matchesPriceBounds(int pricePaise, Integer minPricePaise, Integer maxPricePaise) {
        if (minPricePaise != null && pricePaise < minPricePaise) return false;
        if (maxPricePaise != null && pricePaise > maxPricePaise) return false;
        return true;
    }

    private List<TimeWindow> mergeAdjacentWindows(List<TimeWindow> windows) {
        if (windows.isEmpty()) return windows;
        List<TimeWindow> sorted = windows.stream()
                .sorted(Comparator.comparing(TimeWindow::start).thenComparing(TimeWindow::end))
                .toList();
        List<TimeWindow> merged = new ArrayList<>();
        TimeWindow current = sorted.get(0);
        for (int i = 1; i < sorted.size(); i++) {
            TimeWindow next = sorted.get(i);
            if (!next.start().isAfter(current.end())) {
                LocalTime newEnd = next.end().isAfter(current.end()) ? next.end() : current.end();
                current = new TimeWindow(current.start(), newEnd);
            } else {
                merged.add(current);
                current = next;
            }
        }
        merged.add(current);
        return merged;
    }

    private void applyGroundMatchesToSummary(
            VenueSummaryDto dto,
            List<GroundMatch> groundMatches,
            boolean hasPriceFilter,
            boolean hasExplicitWindow,
            LocalTime reqStart,
            LocalTime reqEnd) {

        dto.setEligibleGroundCount(groundMatches.size());
        int minPrice = groundMatches.stream().mapToInt(GroundMatch::minPricePaise).min().orElse(0);
        int maxPrice = groundMatches.stream().mapToInt(GroundMatch::maxPricePaise).max().orElse(0);
        dto.setStartingPricePaise(minPrice);
        dto.setStartingPriceDisplay(VenueDiscoveryRepository.formatPaise(minPrice));

        if (hasExplicitWindow && reqStart != null && reqEnd != null) {
            dto.setAvailabilityNote(groundMatches.size() + " ground" + (groundMatches.size() == 1 ? "" : "s")
                    + " open " + reqStart + "–" + reqEnd);
            return;
        }

        List<TimeWindow> combinedWindows = mergeAdjacentWindows(
                groundMatches.stream().flatMap(m -> m.windows().stream()).toList()
        );
        String windowText = combinedWindows.stream()
                .limit(2)
                .map(w -> w.start().format(SLOT_TIME_FMT) + "–" + w.end().format(SLOT_TIME_FMT))
                .collect(Collectors.joining(", "));
        if (combinedWindows.size() > 2) {
            windowText += " (+" + (combinedWindows.size() - 2) + " more)";
        }

        if (hasPriceFilter) {
            String priceLabel = minPrice == maxPrice
                    ? VenueDiscoveryRepository.formatPaise(minPrice)
                    : VenueDiscoveryRepository.formatPaise(minPrice) + "–" + VenueDiscoveryRepository.formatPaise(maxPrice);
            dto.setAvailabilityNote(priceLabel + " slots: " + windowText);
        } else {
            int totalSlots = groundMatches.stream().mapToInt(GroundMatch::matchingSlotCount).sum();
            dto.setAvailabilityNote(totalSlots + " slot" + (totalSlots == 1 ? "" : "s") + " open · " + windowText);
        }
    }

    private void sortSummaries(List<VenueSummaryDto> list, SortMode sort, boolean hasLocation) {
        Comparator<VenueSummaryDto> byName = Comparator.comparing(VenueSummaryDto::getVenueName, String.CASE_INSENSITIVE_ORDER)
                .thenComparing(VenueSummaryDto::getVenueId);

        Comparator<VenueSummaryDto> comparator = switch (sort) {
            case DISTANCE_ASC -> hasLocation
                    ? Comparator.comparing(VenueSummaryDto::getDistanceMeters, Comparator.nullsLast(Double::compareTo)).thenComparing(byName)
                    : byName;
            case PRICE_ASC -> Comparator.comparing(VenueSummaryDto::getStartingPricePaise, Comparator.nullsLast(Integer::compareTo)).thenComparing(byName);
            case PRICE_DESC -> Comparator.comparing(VenueSummaryDto::getStartingPricePaise, Comparator.nullsLast(Comparator.reverseOrder())).thenComparing(byName);
            default -> byName;
        };
        list.sort(comparator);
    }

    private void validateRequest(VenueSearchRequest req) {
        if ((req.getLatitude() != null) != (req.getLongitude() != null)) {
            throw new IllegalArgumentException("Both latitude and longitude must be provided together.");
        }
        if (req.getLatitude() != null && (req.getLatitude() < -90.0 || req.getLatitude() > 90.0)) {
            throw new IllegalArgumentException("Latitude must be between -90 and 90.");
        }
        if (req.getLongitude() != null && (req.getLongitude() < -180.0 || req.getLongitude() > 180.0)) {
            throw new IllegalArgumentException("Longitude must be between -180 and 180.");
        }
        if (req.getRadiusKm() != null && (req.getRadiusKm() < 1.0 || req.getRadiusKm() > 500.0)) {
            throw new IllegalArgumentException("radiusKm must be between 1 and 500.");
        }
        if (req.getMinPricePaise() != null && req.getMinPricePaise() < 0) {
            throw new IllegalArgumentException("minPricePaise must be >= 0.");
        }
        if (req.getMaxPricePaise() != null && req.getMaxPricePaise() < 0) {
            throw new IllegalArgumentException("maxPricePaise must be >= 0.");
        }
        if (req.getMinPricePaise() != null && req.getMaxPricePaise() != null
                && req.getMinPricePaise() > req.getMaxPricePaise()) {
            throw new IllegalArgumentException("minPricePaise cannot exceed maxPricePaise.");
        }

        boolean hasDate = req.getDate() != null && !req.getDate().isBlank();
        boolean hasStart = req.getStartTime() != null && !req.getStartTime().isBlank();
        boolean hasEnd = req.getEndTime() != null && !req.getEndTime().isBlank();

        if (!hasDate && (hasStart || hasEnd)) {
            throw new IllegalArgumentException("date must be provided when startTime or endTime is specified.");
        }
        if (hasStart != hasEnd) {
            throw new IllegalArgumentException("Both startTime and endTime must be provided together.");
        }
        if (hasDate) {
            try {
                LocalDate.parse(req.getDate().trim());
                if (hasStart) {
                    LocalTime s = LocalTime.parse(req.getStartTime().trim());
                    LocalTime e = LocalTime.parse(req.getEndTime().trim());
                    if (!s.isBefore(e)) {
                        throw new IllegalArgumentException("startTime must be strictly before endTime.");
                    }
                }
            } catch (DateTimeParseException ex) {
                throw new IllegalArgumentException("Invalid date (YYYY-MM-DD) or time (HH:mm) format.");
            }
        }
    }

    @Transactional(readOnly = true)
    public VenueDetailDto getPublicVenueDetail(UUID venueId) {
        VenueDetailDto detail = discoveryRepository.findPublicVenueById(venueId)
                .orElseThrow(() -> new ResourceNotFoundException("Venue not found or not publicly available"));
        detail.setGrounds(discoveryRepository.findPublicGroundsByVenueId(venueId));
        return detail;
    }

    @Transactional(readOnly = true)
    public List<PublicGroundDto> getPublicGrounds(UUID venueId) {
        discoveryRepository.findPublicVenueById(venueId)
                .orElseThrow(() -> new ResourceNotFoundException("Venue not found or not publicly available"));
        return discoveryRepository.findPublicGroundsByVenueId(venueId);
    }

    @Transactional(readOnly = true)
    public List<SportResponse> getActiveSports() {
        return sportRepository.findAllByActiveTrueOrderBySortOrderAsc().stream()
                .map(s -> new SportResponse(s.getId(), s.getName(), s.getCode(), s.getIcon(), s.getSortOrder()))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<AmenityResponse> getActiveAmenities() {
        return amenityRepository.findAllByActiveTrueOrderBySortOrderAsc().stream()
                .map(a -> new AmenityResponse(a.getId(), a.getName(), a.getCode(), a.getIcon(), a.getSortOrder()))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<String> getPublishedCities() {
        return discoveryRepository.findPublishedCities();
    }
}
