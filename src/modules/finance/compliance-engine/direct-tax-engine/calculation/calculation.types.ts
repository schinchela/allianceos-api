/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * calculation.types.ts
 *
 * Package:
 * DTX-042
 */

export interface CalculationContext {
  taxableAmount: number;

  effectiveRatePercent: number | null;

  currencyCode?: string | null;

  metadata?: Record<string, unknown>;
}