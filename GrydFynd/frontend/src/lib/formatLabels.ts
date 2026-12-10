const EXACT_LABELS: Record<string, string> = {
  RECOGNIZED: 'Fee Applied',
  NOT_APPLICABLE: 'Exempt (Offline)',
  REVERSED: 'Reversed',
  PARTIALLY_REVERSED: 'Partially Reversed',
  DRAFT: 'Scheduled',
  UNDER_REVIEW: 'Pending Approval',
  APPROVED: 'Approved',
  PAID: 'Paid Out',
  SETTLED: 'Settled',
  CANCELLED: 'Cancelled',
  ELIGIBLE: 'Ready for Payout',
  IN_BATCH: 'Included in Payout',
  PENDING_ELIGIBILITY: 'Clearing',
  INELIGIBLE: 'On Hold',
  GENERATED: 'Ready',
  PENDING: 'Preparing',
  FAILED: 'Unavailable',
  PAYMENT_RECEIPT: 'Payment Receipt',
  ADVANCE_RECEIPT: 'Advance Receipt',
  REFUND_RECEIPT: 'Refund Receipt',
  SETTLEMENT_STATEMENT: 'Settlement Statement',
  COMMISSION_STATEMENT: 'Service Fee Statement',
  RAZORPAY: 'Razorpay',
  SIMULATED_GATEWAY: 'Online Gateway',
  CASH: 'Cash',
  UPI_OFFLINE: 'UPI (Offline)',
  GATEWAY_VERIFIED: 'Gateway Verified',
  SIMULATED_DEV: 'Online Gateway',
  STAFF_RECORDED: 'Recorded at Venue',
  REQUESTED: 'Requested',
  PROCESSING: 'Processing',
  PROCESSED: 'Processed',
  RECONCILIATION_REQUIRED: 'Needs Review',
  ONLINE_REVERSAL: 'Online Reversal',
};

/** Formats internal backend enum codes into clean user-facing labels. */
export function formatStatusLabel(value: string | null | undefined): string {
  if (!value) return '—';
  const mapped = EXACT_LABELS[value];
  if (mapped) return mapped;
  return value
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}
