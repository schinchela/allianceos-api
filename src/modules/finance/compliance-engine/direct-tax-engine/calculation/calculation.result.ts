/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * calculation.result.ts
 *
 * Package:
 * DTX-042
 */

export type CalculationStatus =
  | "NOT_CALCULATED"
  | "CALCULATED";

export interface CalculationResult {
  status: CalculationStatus;

  calculationApplicable: boolean;

  taxableAmount: number;

  effectiveRatePercent: number | null;

  taxAmount: number;

  currencyCode?: string | null;

  reason: string;

  metadata?: Record<string, unknown>;
}