/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * effectiveRate.result.ts
 *
 * Package:
 * DTX-041
 */

export type EffectiveRateStatus =
  | "NOT_EVALUATED"
  | "NO_RATE"
  | "EFFECTIVE_RATE_DETERMINED";

export interface EffectiveRateResult {
  status: EffectiveRateStatus;

  effectiveRateApplicable: boolean;

  effectiveRatePercent: number | null;

  baseRatePercent: number | null;

  reliefRatePercent?: number | null;

  higherRatePercent?: number | null;

  reason: string;

  metadata?: Record<string, unknown>;
}