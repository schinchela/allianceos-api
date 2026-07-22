export type ReliefStatus =
  | "NOT_EVALUATED"
  | "NO_RELIEF"
  | "LOWER_RATE"
  | "NIL_RATE"
  | "EXEMPT"
  | "TREATY_RATE";

export interface ReliefResult {
  status: ReliefStatus;

  reliefApplicable: boolean;

  adjustedRatePercent?: number | null;

  exemptionReason?: string | null;

  certificateNumber?: string | null;

  effectiveFrom?: string | null;

  effectiveTo?: string | null;

  reason: string;

  metadata?: Record<string, unknown>;
}