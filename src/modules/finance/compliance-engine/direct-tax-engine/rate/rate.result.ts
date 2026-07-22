/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * rate.result.ts
 *
 * Package:
 * DTX-032
 */

export type RateEvaluationStatus =
  | "NOT_EVALUATED"
  | "RATE_NOT_APPLICABLE"
  | "RATE_APPLICABLE"
  | "RATE_REQUIRES_MANUAL_REVIEW";

export interface RateEvaluationResult {
  status: RateEvaluationStatus;

  applicable: boolean;

  ratePercent: number | null;

  reason: string;

  metadata?: Record<string, unknown>;
}