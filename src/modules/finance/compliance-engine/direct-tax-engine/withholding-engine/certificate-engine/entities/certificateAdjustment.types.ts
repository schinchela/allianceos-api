export type DirectTaxCertificateAdjustmentType =
  | "NONE"
  | "LOWER_RATE"
  | "NIL_RATE"
  | "AMOUNT_LIMIT_EXHAUSTED"
  | "EXPIRED"
  | "NOT_APPLICABLE";

export interface DirectTaxCertificateAdjustment {
  adjustmentType: DirectTaxCertificateAdjustmentType;

  certificateId?: string | null;

  certificateNumber?: string | null;

  certificateRatePercent?: number | null;

  certificateAmountLimit?: number | null;

  remainingAmount?: number | null;

  applicableAmount: number;

  effectiveRatePercent?: number | null;

  applied: boolean;

  reason: string;

  metadata?: Record<string, unknown>;
}