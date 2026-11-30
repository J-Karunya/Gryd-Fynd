package com.grydfynd.discovery.service;

import com.grydfynd.common.exception.ResourceNotFoundException;
import com.grydfynd.discovery.dto.*;
import com.grydfynd.discovery.repository.VenueDiscoveryRepository;
import com.grydfynd.venue.dto.SportResponse;
import com.grydfynd.venue.repository.SportRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class DiscoveryService {

    private static final Logger log = LoggerFactory.getLogger(DiscoveryService.class);

    private final VenueDiscoveryRepository discoveryRepository;
    private final SportRepository sportRepository;

    public DiscoveryService(VenueDiscoveryRepository discoveryRepository,
                            SportRepository sportRepository) {
        this.discoveryRepository = discoveryRepository;
        this.sportRepository = sportRepository;
    }

    // ----------------------------------------------------------------
    // Venue search (Mode A — general metadata search)
    // ----------------------------------------------------------------
    @Transactional(readOnly = true)
    public DiscoveryPageResponse searchVenues(VenueSearchRequest req) {
        log.debug("Discovery search: q={}, city={}, sport={}, hasLocation={}, page={}, size={}",
                req.getQ(), req.getCity(), req.getSport(), req.hasLocation(), req.getPage(), req.getSize());

        List<VenueSummaryDto> venues = discoveryRepository.searchVenues(req);
        long total = discoveryRepository.countVenues(req);

        String mode = req.isAvailabilityAware() ? "AVAILABILITY_AWARE" : "GENERAL";
        return new DiscoveryPageResponse(venues, req.getPage(), req.getSize(), total, mode);
    }

    // ----------------------------------------------------------------
    // Venue detail
    // ----------------------------------------------------------------
    @Transactional(readOnly = true)
    public VenueDetailDto getPublicVenueDetail(UUID venueId) {
        VenueDetailDto detail = discoveryRepository.findPublicVenueById(venueId)
                .orElseThrow(() -> new ResourceNotFoundException("Venue not found or not publicly available"));

        // Load grounds
        List<PublicGroundDto> grounds = discoveryRepository.findPublicGroundsByVenueId(venueId);
        detail.setGrounds(grounds);

        return detail;
    }

    // ----------------------------------------------------------------
    // Public grounds for a venue
    // ----------------------------------------------------------------
    @Transactional(readOnly = true)
    public List<PublicGroundDto> getPublicGrounds(UUID venueId) {
        // Validate venue is public (throws if not found/published)
        discoveryRepository.findPublicVenueById(venueId)
                .orElseThrow(() -> new ResourceNotFoundException("Venue not found or not publicly available"));
        return discoveryRepository.findPublicGroundsByVenueId(venueId);
    }

    // ----------------------------------------------------------------
    // Active sports catalog
    // ----------------------------------------------------------------
    @Transactional(readOnly = true)
    public List<SportResponse> getActiveSports() {
        return sportRepository.findAll().stream()
                .filter(s -> s.isActive())
                .sorted((a, b) -> Integer.compare(a.getSortOrder(), b.getSortOrder()))
                .map(s -> new SportResponse(s.getId(), s.getName(), s.getCode(), s.getIcon(), s.getSortOrder()))
                .collect(Collectors.toList());
    }

    // ----------------------------------------------------------------
    // Cities for autocomplete
    // ----------------------------------------------------------------
    @Transactional(readOnly = true)
    public List<String> getPublishedCities() {
        return discoveryRepository.findPublishedCities();
    }
}
