package com.grydfynd.payment.gateway;

import com.grydfynd.payment.config.PaymentProperties;
import com.grydfynd.payment.enums.GatewayType;
import com.grydfynd.payment.exception.GatewayUnavailableException;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

/**
 * Explicitly isolated development/test-only simulated gateway for browser E2E verification.
 * Forbidden under production profiles; transactions are flagged SIMULATED_DEV, never GATEWAY_VERIFIED.
 */
@Component
@Profile({"dev", "test"})
public class SimulatedPaymentGateway implements PaymentGateway {

    private static final String SIM_SECRET = "grydfynd-dev-sim-secret-not-for-prod";
    private static final String SIM_WEBHOOK_SECRET = "grydfynd-dev-sim-webhook-not-for-prod";

    private final PaymentProperties properties;
    private final AtomicLong seq = new AtomicLong(1000);
    private final Map<String, GatewayOrderResult> orders = new ConcurrentHashMap<>();
    private final Map<String, List<GatewayPaymentDetails>> paymentsByOrder = new ConcurrentHashMap<>();
    private final Map<String, GatewayPaymentDetails> paymentsById = new ConcurrentHashMap<>();

    public SimulatedPaymentGateway(PaymentProperties properties) {
        this.properties = properties;
    }

    @Override
    public String gatewayName() {
        return GatewayType.SIMULATED_DEV.name();
    }

    @Override
    public boolean isSimulated() {
        return true;
    }

    @Override
    public boolean isAvailable() {
        return properties.isSimulatedGatewayEnabled();
    }

    @Override
    public String publicCheckoutKey() {
        if (!isAvailable()) {
            throw new GatewayUnavailableException("Simulated payment gateway is disabled.");
        }
        return "sim_dev_key_not_razorpay";
    }

    @Override
    public GatewayOrderResult createOrder(GatewayCreateOrderCommand command) {
        if (!isAvailable()) {
            throw new GatewayUnavailableException("Simulated payment gateway is disabled.");
        }
        String orderId = "sim_order_" + seq.incrementAndGet();
        GatewayOrderResult result = new GatewayOrderResult(
                gatewayName(),
                orderId,
                command.amountPaise(),
                command.currency(),
                "created",
                command.bookingReference(),
                Instant.now()
        );
        orders.put(orderId, result);
        paymentsByOrder.put(orderId, new ArrayList<>());
        return result;
    }

    @Override
    public GatewayPaymentDetails fetchPayment(String gatewayPaymentId) {
        if (!isAvailable()) {
            throw new GatewayUnavailableException("Simulated payment gateway is disabled.");
        }
        GatewayPaymentDetails found = paymentsById.get(gatewayPaymentId);
        if (found == null) {
            return new GatewayPaymentDetails(
                    gatewayName(),
                    gatewayPaymentId,
                    null,
                    0,
                    "INR",
                    GatewayPaymentStatus.UNKNOWN,
                    "simulated",
                    "NOT_FOUND",
                    "Simulated payment not found",
                    null,
                    "{}"
            );
        }
        return found;
    }

    @Override
    public List<GatewayPaymentDetails> fetchOrderPayments(String gatewayOrderId) {
        if (!isAvailable()) {
            throw new GatewayUnavailableException("Simulated payment gateway is disabled.");
        }
        return new ArrayList<>(paymentsByOrder.getOrDefault(gatewayOrderId, List.of()));
    }

    @Override
    public boolean verifyCheckoutSignature(String gatewayOrderId, String gatewayPaymentId, String signature) {
        return HmacSignatureVerifier.verifyCheckoutSignature(gatewayOrderId, gatewayPaymentId, signature, SIM_SECRET);
    }

    @Override
    public boolean verifyWebhookSignature(String rawPayload, String signatureHeader) {
        return HmacSignatureVerifier.verifyWebhookSignature(rawPayload, signatureHeader, SIM_WEBHOOK_SECRET);
    }

    /**
     * Records a simulated outcome in dev/test and returns callback params or status.
     */
    public GatewayPaymentDetails simulatePaymentOutcome(
            String gatewayOrderId,
            int amountPaise,
            String currency,
            GatewayPaymentStatus status,
            String method,
            String errorCode,
            String errorDescription) {
        if (!isAvailable()) {
            throw new GatewayUnavailableException("Simulated payment gateway is disabled.");
        }
        String paymentId = "sim_pay_" + seq.incrementAndGet();
        Instant capturedAt = status == GatewayPaymentStatus.CAPTURED ? Instant.now() : null;
        GatewayPaymentDetails details = new GatewayPaymentDetails(
                gatewayName(),
                paymentId,
                gatewayOrderId,
                amountPaise,
                currency,
                status,
                method != null ? method : "simulated_upi",
                errorCode,
                errorDescription,
                capturedAt,
                "{\"id\":\"" + paymentId + "\",\"order_id\":\"" + gatewayOrderId + "\",\"status\":\""
                        + status.name().toLowerCase(Locale.ROOT) + "\",\"simulated\":true}"
        );
        paymentsById.put(paymentId, details);
        paymentsByOrder.computeIfAbsent(gatewayOrderId, k -> new ArrayList<>()).add(details);
        return details;
    }

    public String signSimulatedCheckout(String gatewayOrderId, String gatewayPaymentId) {
        return HmacSignatureVerifier.computeHmacSha256Hex(gatewayOrderId + "|" + gatewayPaymentId, SIM_SECRET);
    }

    public String signSimulatedWebhook(String rawPayload) {
        return HmacSignatureVerifier.computeHmacSha256Hex(rawPayload, SIM_WEBHOOK_SECRET);
    }
}
