/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * higherRate.types.ts
 *
 * Package:
 * DTX-040
 */

export interface HigherRateContext {
  baseRatePercent: number | null;

  reliefRatePercent?: number | null;

  panAvailable?: boolean | null;

  specifiedPerson?: boolean | null;

  metadata?: Record<string, unknown>;
}