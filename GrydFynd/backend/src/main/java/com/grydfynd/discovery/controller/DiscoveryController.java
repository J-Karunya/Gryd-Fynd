package com.grydfynd.discovery.controller;

import com.grydfynd.discovery.dto.*;
import com.grydfynd.discovery.enums.SortMode;
import com.grydfynd.discovery.service.DiscoveryService;
import com.grydfynd.venue.dto.SportResponse;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/**
 * Public marketplace discovery endpoints.
 * All GET endpoints here are permit-all (no authentication required).
 */
@RestController
@RequestMapping("/api/v1/discovery")
public class DiscoveryController {

    private final DiscoveryService discoveryService;

    public DiscoveryController(DiscoveryService discoveryService) {
        this.discoveryService = discoveryService;
    }

    /**
     * GET /api/v1/discovery/sports
     * Returns all active sports for sport-category browsing UI.
     */
    @GetMapping("/sports")
    public ResponseEntity<List<SportResponse>> getSports() {
        return ResponseEntity.ok(discoveryService.getActiveSports());
    }

    /**
     * GET /api/v1/discovery/cities
     * Returns distinct cities that have at least one published, active venue.
     */
    @GetMapping("/cities")
    public ResponseEntity<List<String>> getCities() {
        return ResponseEntity.ok(discoveryService.getPublishedCities());
    }

    /**
     * GET /api/v1/discovery/venues
     * Paginated venue search with optional filters.
     * Query params: q, city, sport, latitude, longitude, radiusKm,
     *               minPricePaise, maxPricePaise, date, startTime, endTime,
     *               sort (RELEVANCE|DISTANCE_ASC|PRICE_ASC|PRICE_DESC|NAME_ASC),
     *               page, size
     */
    @GetMapping("/venues")
    public ResponseEntity<DiscoveryPageResponse> searchVenues(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String sport,
            @RequestParam(required = false) Double latitude,
            @RequestParam(required = false) Double longitude,
            @RequestParam(required = false, defaultValue = "25.0") Double radiusKm,
            @RequestParam(required = false) Integer minPricePaise,
            @RequestParam(required = false) Integer maxPricePaise,
            @RequestParam(required = false) String date,
            @RequestParam(required = false) String startTime,
            @RequestParam(required = false) String endTime,
            @RequestParam(required = false, defaultValue = "RELEVANCE") String sort,
            @RequestParam(required = false, defaultValue = "0") int page,
            @RequestParam(required = false, defaultValue = "12") int size) {

        VenueSearchRequest req = new VenueSearchRequest();
        req.setQ(q);
        req.setCity(city);
        req.setSport(sport);
        req.setLatitude(latitude);
        req.setLongitude(longitude);
        req.setRadiusKm(radiusKm);
        req.setMinPricePaise(minPricePaise);
        req.setMaxPricePaise(maxPricePaise);
        req.setDate(date);
        req.setStartTime(startTime);
        req.setEndTime(endTime);
        try {
            req.setSort(SortMode.valueOf(sort.toUpperCase()));
        } catch (IllegalArgumentException e) {
            req.setSort(SortMode.RELEVANCE);
        }
        req.setPage(Math.max(0, page));
        req.setSize(size < 1 || size > 50 ? 12 : size);

        return ResponseEntity.ok(discoveryService.searchVenues(req));
    }

    /**
     * GET /api/v1/discovery/venues/{venueId}
     * Full public venue detail including grounds.
     */
    @GetMapping("/venues/{venueId}")
    public ResponseEntity<VenueDetailDto> getVenueDetail(@PathVariable UUID venueId) {
        return ResponseEntity.ok(discoveryService.getPublicVenueDetail(venueId));
    }

    /**
     * GET /api/v1/discovery/venues/{venueId}/grounds
     * Public list of active grounds for a venue.
     */
    @GetMapping("/venues/{venueId}/grounds")
    public ResponseEntity<List<PublicGroundDto>> getVenueGrounds(@PathVariable UUID venueId) {
        return ResponseEntity.ok(discoveryService.getPublicGrounds(venueId));
    }
}
