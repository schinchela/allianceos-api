/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * rate.types.ts
 *
 * Package:
 * DTX-032
 */

export interface RateEvaluationContext {
  payerType?: string | null;

  payeeType?: string | null;

  residency?: string | null;

  certificateRatePercent?: number | null;

  panAvailable?: boolean | null;

  treatyRatePercent?: number | null;

  averageRatePercent?: number | null;

  metadata?: Record<string, unknown>;
}