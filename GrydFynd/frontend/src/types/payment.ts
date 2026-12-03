import type { BookingPaymentOutcome, BookingStatus } from './booking';

export type PaymentGatewayMode = 'RAZORPAY' | 'SIMULATED_DEV' | 'DISABLED';

export interface PaymentGatewayConfigResponse {
  onlinePaymentAvailable: boolean;
  mode: PaymentGatewayMode;
  simulated: boolean;
  gatewayName: string | null;
  checkoutKey: string | null;
  message: string | null;
}

export interface PaymentOrderResponse {
  attemptId: string;
  bookingId: string;
  bookingReference: string;
  bookingStatus: BookingStatus;
  paymentOutcome: BookingPaymentOutcome;
  attemptStatus: string;
  gatewayName: string;
  simulated: boolean;
  gatewayOrderId: string;
  checkoutKey: string;
  amountPaise: number;
  currency: string;
  paymentDeadlineAt: string | null;
  reservationExpiresAt: string | null;
  serverTime: string;
  customerName: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
}

export interface VerifyPaymentRequest {
  bookingId: string;
  attemptId?: string;
  gatewayOrderId: string;
  gatewayPaymentId: string;
  gatewaySignature: string;
}

export interface PaymentAttemptSummary {
  attemptId: string;
  attemptNumber: number;
  status: string;
  gatewayName: string;
  simulated: boolean;
  gatewayOrderId: string | null;
  gatewayPaymentId: string | null;
  amountPaise: number;
  currency: string;
  failureCode: string | null;
  failureReason: string | null;
  expiresAt: string | null;
  updatedAt: string;
}

export interface CompensationSummary {
  compensationId: string;
  compensationType: string;
  amountPaise: number;
  currency: string;
  status: string;
  reason: string;
  createdAt: string;
}

export interface GatewayPaymentRecordItem {
  paymentId: string;
  bookingId: string;
  amountPaise: number;
  currency: string;
  paymentMethod: string;
  verificationType: string;
  status: string;
  externalTransactionRef: string | null;
  notes: string | null;
  receivedAt: string;
  createdAt: string;
}

export interface BookingPaymentStatusResponse {
  bookingId: string;
  bookingReference: string;
  bookingStatus: BookingStatus;
  paymentOutcome: BookingPaymentOutcome;
  priceSnapshotPaise: number;
  paidPaise: number;
  remainingPaise: number;
  currency: string;
  reservationExpiresAt: string | null;
  paymentDeadlineAt: string | null;
  serverTime: string;
  onlinePaymentAvailable: boolean;
  gatewayMode: PaymentGatewayMode;
  simulated: boolean;
  checkoutKey: string | null;
  latestAttempt: PaymentAttemptSummary | null;
  payments: GatewayPaymentRecordItem[];
  compensations: CompensationSummary[];
}

export interface SimulatedOutcomeResponse {
  gatewayName: string;
  gatewayOrderId: string;
  gatewayPaymentId: string;
  gatewaySignature: string | null;
  simulatedStatus: string;
  webhookDelivered: boolean;
}
