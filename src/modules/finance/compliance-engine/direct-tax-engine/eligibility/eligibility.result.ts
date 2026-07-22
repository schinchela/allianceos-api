
/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * eligibility.result.ts
 *
 * Package:
 * DTX-037
 */

export type EligibilityStatus =
  | "NOT_EVALUATED"
  | "ELIGIBLE"
  | "NOT_ELIGIBLE";

export interface EligibilityResult {
  status: EligibilityStatus;

  eligible: boolean;

  reason: string;

  metadata?: Record<string, unknown>;
}