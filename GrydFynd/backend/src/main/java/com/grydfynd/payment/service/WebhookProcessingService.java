package com.grydfynd.payment.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.grydfynd.booking.enums.ActorType;
import com.grydfynd.payment.config.PaymentProperties;
import com.grydfynd.payment.dto.WebhookReceiptResponse;
import com.grydfynd.payment.entity.PaymentAttempt;
import com.grydfynd.payment.entity.WebhookEvent;
import com.grydfynd.payment.enums.GatewayType;
import com.grydfynd.payment.enums.PaymentAttemptStatus;
import com.grydfynd.payment.enums.WebhookEventStatus;
import com.grydfynd.payment.exception.GatewayTimeoutException;
import com.grydfynd.payment.exception.GatewayUnavailableException;
import com.grydfynd.payment.exception.WebhookSignatureException;
import com.grydfynd.payment.gateway.*;
import com.grydfynd.payment.repository.PaymentAttemptRepository;
import com.grydfynd.payment.repository.WebhookEventRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

/**
 * Persistent Razorpay webhook inbox + idempotent processor.
 * Verifies exact raw request body signatures, persists deduplicated sanitized payloads,
 * prevents out-of-order state regression, and routes captures into PaymentOrchestrationService.
 */
@Service
public class WebhookProcessingService {

    private static final Logger log = LoggerFactory.getLogger(WebhookProcessingService.class);

    private final TransactionTemplate txTemplate;
    private final PaymentProperties properties;
    private final PaymentGatewayRegistry gatewayRegistry;
    private final WebhookEventRepository webhookEventRepository;
    private final PaymentAttemptRepository attemptRepository;
    private final PaymentOrchestrationService orchestrationService;
    private final ObjectMapper objectMapper;

    public WebhookProcessingService(
            PlatformTransactionManager transactionManager,
            PaymentProperties properties,
            PaymentGatewayRegistry gatewayRegistry,
            WebhookEventRepository webhookEventRepository,
            PaymentAttemptRepository attemptRepository,
            PaymentOrchestrationService orchestrationService,
            ObjectMapper objectMapper) {
        this.txTemplate = new TransactionTemplate(transactionManager);
        this.properties = properties;
        this.gatewayRegistry = gatewayRegistry;
        this.webhookEventRepository = webhookEventRepository;
        this.attemptRepository = attemptRepository;
        this.orchestrationService = orchestrationService;
        this.objectMapper = objectMapper;
    }

    public WebhookReceiptResponse receiveRazorpayWebhook(
            String rawBody,
            String signatureHeader,
            String eventIdHeader) {

        RazorpayPaymentGateway razorpay = gatewayRegistry.getRazorpayGateway();
        if (!razorpay.verifyWebhookSignature(rawBody, signatureHeader)) {
            log.warn("Rejected Razorpay webhook due to invalid or missing signature");
            throw new WebhookSignatureException("Invalid webhook signature");
        }

        return ingestAndProcess(GatewayType.RAZORPAY.name(), rawBody, eventIdHeader);
    }

    public WebhookReceiptResponse receiveSimulatedWebhook(
            String rawBody,
            String signatureHeader,
            String eventIdHeader) {

        SimulatedPaymentGateway sim = gatewayRegistry.getSimulatedGateway()
                .orElseThrow(() -> new GatewayUnavailableException("Simulated payment gateway is not enabled"));
        if (!sim.verifyWebhookSignature(rawBody, signatureHeader)) {
            throw new WebhookSignatureException("Invalid simulated webhook signature");
        }
        return ingestAndProcess(GatewayType.SIMULATED_DEV.name(), rawBody, eventIdHeader);
    }

    public WebhookReceiptResponse ingestAndProcess(String gatewayName, String rawBody, String providerEventId) {
        ParsedWebhook parsed = parseWebhook(gatewayName, rawBody, providerEventId);

        Optional<WebhookEvent> existing = webhookEventRepository.findByGatewayNameAndDedupKey(gatewayName, parsed.dedupKey());
        if (existing.isPresent()) {
            WebhookEvent found = existing.get();
            if (found.getStatus() == WebhookEventStatus.RECEIVED || found.getStatus() == WebhookEventStatus.FAILED) {
                processEvent(found.getId());
            }
            return new WebhookReceiptResponse(true, true, "DUPLICATE_IGNORED", "Duplicate webhook event ignored cleanly");
        }

        UUID savedEventId;
        try {
            savedEventId = txTemplate.execute(status -> {
                WebhookEvent evt = new WebhookEvent();
                evt.setGatewayName(gatewayName);
                evt.setProviderEventId(trimToNull(providerEventId));
                evt.setDedupKey(parsed.dedupKey());
                evt.setEventType(parsed.eventType());
                evt.setGatewayOrderId(parsed.gatewayOrderId());
                evt.setGatewayPaymentId(parsed.gatewayPaymentId());
                evt.setPayloadSha256(parsed.payloadSha256());
                evt.setSanitizedPayload(parsed.sanitizedPayload());
                evt.setSignatureVerified(true);
                evt.setStatus(WebhookEventStatus.RECEIVED);
                evt.setMaxRetries(properties.getWebhookMaxRetries());
                evt.setUpdatedAt(Instant.now());
                return webhookEventRepository.save(evt).getId();
            });
        } catch (DataIntegrityViolationException ex) {
            return new WebhookReceiptResponse(true, true, "DUPLICATE_IGNORED", "Duplicate webhook delivery deduplicated");
        }

        if (savedEventId != null) {
            processEvent(savedEventId);
        }

        WebhookEventStatus finalStatus = webhookEventRepository.findById(savedEventId)
                .map(WebhookEvent::getStatus)
                .orElse(WebhookEventStatus.RECEIVED);

        return new WebhookReceiptResponse(
                true,
                false,
                finalStatus.name(),
                "Webhook event accepted for idempotent processing"
        );
    }

    public void processEvent(UUID webhookEventId) {
        ClaimedEvent claimed = txTemplate.execute(status -> claimEvent(webhookEventId));
        if (claimed == null) {
            return;
        }

        try {
            executeClaimedEvent(claimed);
            txTemplate.executeWithoutResult(status -> markProcessed(webhookEventId, claimed.ignoredOutcome()));
        } catch (Exception ex) {
            log.warn("Webhook event processing error [webhookEventId={}, eventType={}, error={}]",
                    webhookEventId, claimed.eventType(), ex.getMessage());
            txTemplate.executeWithoutResult(status -> markFailed(webhookEventId, ex.getMessage()));
        }
    }

    private record ClaimedEvent(
            UUID id,
            String gatewayName,
            String eventType,
            String gatewayOrderId,
            String gatewayPaymentId,
            String sanitizedPayload,
            boolean alreadyFinalized,
            boolean ignoredOutcome
    ) {}

    private ClaimedEvent claimEvent(UUID webhookEventId) {
        WebhookEvent event = webhookEventRepository.findByIdForUpdate(webhookEventId).orElse(null);
        if (event == null) {
            return null;
        }
        if (event.getStatus() == WebhookEventStatus.PROCESSED
                || event.getStatus() == WebhookEventStatus.IGNORED
                || event.getStatus() == WebhookEventStatus.DEAD_LETTER) {
            return null;
        }
        event.setStatus(WebhookEventStatus.PROCESSING);
        event.setUpdatedAt(Instant.now());
        webhookEventRepository.save(event);

        return new ClaimedEvent(
                event.getId(),
                event.getGatewayName(),
                event.getEventType(),
                event.getGatewayOrderId(),
                event.getGatewayPaymentId(),
                event.getSanitizedPayload(),
                false,
                false
        );
    }

    private void executeClaimedEvent(ClaimedEvent event) throws Exception {
        PaymentAttempt attempt = resolveAttempt(event.gatewayName(), event.gatewayOrderId(), event.gatewayPaymentId());
        if (attempt == null) {
            log.info("Webhook event did not match any local payment_attempt [eventId={}, orderId={}, paymentId={}]",
                    event.id(), event.gatewayOrderId(), event.gatewayPaymentId());
            return;
        }

        PaymentGateway gateway = gatewayRegistry.requireByName(attempt.getGatewayName());

        // Never trust out-of-order payload fields blindly if we can verify authoritatively from gateway API
        GatewayPaymentDetails authoritative = fetchAuthoritativePayment(gateway, event, attempt);
        if (authoritative == null) {
            throw new GatewayUnavailableException("Unable to verify payment details from gateway for webhook event " + event.id());
        }

        if (authoritative.gatewayOrderId() != null && attempt.getGatewayOrderId() != null
                && !authoritative.gatewayOrderId().equals(attempt.getGatewayOrderId())) {
            throw new IllegalStateException("Authoritative payment order mismatch during webhook processing");
        }
        if (authoritative.amountPaise() > 0 && authoritative.amountPaise() != attempt.getAmountPaise()) {
            throw new IllegalStateException("Authoritative payment amount mismatch during webhook processing");
        }
        if (authoritative.currency() != null && !attempt.getCurrency().equalsIgnoreCase(authoritative.currency())) {
            throw new IllegalStateException("Authoritative payment currency mismatch during webhook processing");
        }

        if (authoritative.status() == GatewayPaymentStatus.CAPTURED) {
            orchestrationService.recordCapturedPayment(
                    attempt.getId(),
                    authoritative,
                    null,
                    ActorType.WEBHOOK,
                    null,
                    "WEBHOOK:" + event.eventType()
            );
        } else {
            orchestrationService.recordNonCapturedOutcome(
                    attempt.getId(),
                    authoritative,
                    "Webhook reported status: " + authoritative.status()
            );
        }
    }

    private GatewayPaymentDetails fetchAuthoritativePayment(
            PaymentGateway gateway,
            ClaimedEvent event,
            PaymentAttempt attempt) {
        if (event.gatewayPaymentId() != null && gateway.isAvailable()) {
            return gateway.fetchPayment(event.gatewayPaymentId());
        }
        if (attempt.getGatewayOrderId() != null && gateway.isAvailable()) {
            List<GatewayPaymentDetails> payments = gateway.fetchOrderPayments(attempt.getGatewayOrderId());
            return payments.stream()
                    .filter(p -> p.status() == GatewayPaymentStatus.CAPTURED)
                    .findFirst()
                    .orElse(payments.isEmpty() ? null : payments.get(0));
        }
        // If gateway temporarily disabled during unit webhook replay test without live HTTP, throw to trigger retry
        throw new GatewayUnavailableException("Gateway unavailable to verify webhook event " + event.id());
    }

    private PaymentAttempt resolveAttempt(String gatewayName, String orderId, String paymentId) {
        if (orderId != null) {
            Optional<PaymentAttempt> byOrder = attemptRepository.findByGatewayNameAndGatewayOrderId(gatewayName, orderId);
            if (byOrder.isPresent()) {
                return byOrder.get();
            }
        }
        if (paymentId != null) {
            return attemptRepository.findByGatewayNameAndGatewayPaymentId(gatewayName, paymentId).orElse(null);
        }
        return null;
    }

    private void markProcessed(UUID webhookEventId, boolean ignored) {
        webhookEventRepository.findByIdForUpdate(webhookEventId).ifPresent(evt -> {
            Instant now = Instant.now();
            evt.setStatus(ignored ? WebhookEventStatus.IGNORED : WebhookEventStatus.PROCESSED);
            evt.setProcessedAt(now);
            evt.setNextRetryAt(null);
            evt.setLastError(null);
            evt.setUpdatedAt(now);
            webhookEventRepository.save(evt);
        });
    }

    private void markFailed(UUID webhookEventId, String errorMsg) {
        webhookEventRepository.findByIdForUpdate(webhookEventId).ifPresent(evt -> {
            Instant now = Instant.now();
            int nextCount = evt.getRetryCount() + 1;
            evt.setRetryCount(nextCount);
            evt.setLastError(truncate(errorMsg, 1000));
            if (nextCount >= evt.getMaxRetries()) {
                evt.setStatus(WebhookEventStatus.DEAD_LETTER);
                evt.setNextRetryAt(null);
            } else {
                evt.setStatus(WebhookEventStatus.FAILED);
                long backoffSeconds = Math.min(300L, (long) properties.getWebhookRetryDelaySeconds() * (1L << Math.min(nextCount - 1, 4)));
                evt.setNextRetryAt(now.plusSeconds(backoffSeconds));
            }
            evt.setUpdatedAt(now);
            webhookEventRepository.save(evt);
        });
    }

    private record ParsedWebhook(
            String eventType,
            String gatewayOrderId,
            String gatewayPaymentId,
            String payloadSha256,
            String sanitizedPayload,
            String dedupKey
    ) {}

    private ParsedWebhook parseWebhook(String gatewayName, String rawBody, String providerEventId) {
        try {
            JsonNode root = objectMapper.readTree(rawBody);
            String eventType = textOrDefault(root, "event", "unknown");
            JsonNode paymentEntity = root.path("payload").path("payment").path("entity");
            JsonNode orderEntity = root.path("payload").path("order").path("entity");

            String paymentId = textOrNull(paymentEntity, "id");
            String orderId = textOrNull(paymentEntity, "order_id");
            if (orderId == null) {
                orderId = textOrNull(orderEntity, "id");
            }

            String sha256 = HmacSignatureVerifier.sha256Hex(rawBody);
            String cleanProviderId = trimToNull(providerEventId);
            String dedupKey;
            if (cleanProviderId != null) {
                dedupKey = "EVT:" + cleanProviderId;
            } else if (paymentId != null) {
                dedupKey = eventType + ":PAY:" + paymentId;
            } else if (orderId != null) {
                dedupKey = eventType + ":ORD:" + orderId + ":" + sha256.substring(0, 12);
            } else {
                dedupKey = eventType + ":SHA:" + sha256;
            }

            // PII minimization: strip customer email, contact, notes PII before persistence
            ObjectNode sanitized = objectMapper.createObjectNode();
            sanitized.put("event", eventType);
            if (!paymentEntity.isMissingNode()) {
                ObjectNode sp = objectMapper.createObjectNode();
                copyField(paymentEntity, sp, "id");
                copyField(paymentEntity, sp, "order_id");
                copyField(paymentEntity, sp, "amount");
                copyField(paymentEntity, sp, "currency");
                copyField(paymentEntity, sp, "status");
                copyField(paymentEntity, sp, "captured");
                copyField(paymentEntity, sp, "method");
                copyField(paymentEntity, sp, "error_code");
                copyField(paymentEntity, sp, "error_description");
                sanitized.set("payment", sp);
            }
            if (!orderEntity.isMissingNode()) {
                ObjectNode so = objectMapper.createObjectNode();
                copyField(orderEntity, so, "id");
                copyField(orderEntity, so, "amount");
                copyField(orderEntity, so, "currency");
                copyField(orderEntity, so, "status");
                copyField(orderEntity, so, "receipt");
                sanitized.set("order", so);
            }

            return new ParsedWebhook(
                    eventType,
                    orderId,
                    paymentId,
                    sha256,
                    objectMapper.writeValueAsString(sanitized),
                    dedupKey
            );
        } catch (Exception ex) {
            throw new IllegalArgumentException("Malformed webhook JSON payload", ex);
        }
    }

    private void copyField(JsonNode src, ObjectNode dest, String field) {
        if (src.has(field) && !src.get(field).isNull()) {
            dest.set(field, src.get(field));
        }
    }

    private static String textOrNull(JsonNode node, String field) {
        JsonNode val = node.path(field);
        return (val.isMissingNode() || val.isNull() || val.asText().isBlank()) ? null : val.asText();
    }

    private static String textOrDefault(JsonNode node, String field, String fallback) {
        String v = textOrNull(node, field);
        return v != null ? v : fallback;
    }

    private static String trimToNull(String s) {
        if (s == null) return null;
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }

    private static String truncate(String s, int max) {
        if (s == null) return null;
        return s.length() <= max ? s : s.substring(0, max);
    }
}
