/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * higherRate.result.ts
 *
 * Package:
 * DTX-040
 */

export type HigherRateStatus =
  | "NOT_EVALUATED"
  | "NO_HIGHER_RATE"
  | "HIGHER_RATE_APPLIED";

export interface HigherRateResult {
  status: HigherRateStatus;

  higherRateApplicable: boolean;

  effectiveRatePercent: number | null;

  baseRatePercent: number | null;

  reason: string;

  metadata?: Record<string, unknown>;
}