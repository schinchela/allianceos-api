import type {
  DirectTaxCertificateAdjustment,
} from "./certificateAdjustment.types";

export interface DirectTaxCertificateResolutionResult {
  resolved: boolean;

  certificateAvailable: boolean;

  certificateApplied: boolean;

  certificateId?: string | null;

  certificateNumber?: string | null;

  effectiveRatePercent?: number | null;

  amountCovered?: number | null;

  remainingCertificateAmount?: number | null;

  adjustment: DirectTaxCertificateAdjustment;

  reason: string;

  metadata?: Record<string, unknown>;
}