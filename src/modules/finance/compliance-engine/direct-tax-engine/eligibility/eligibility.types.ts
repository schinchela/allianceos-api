/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * eligibility.types.ts
 *
 * Package:
 * DTX-037
 */

export interface EligibilityContext {
  taxDirection: "WITHHOLDING" | "COLLECTION";

  payerType?: string | null;

  payeeType?: string | null;

  residency?: "RESIDENT" | "NON_RESIDENT" | "BOTH" | null;

  panAvailable?: boolean | null;

  tanAvailable?: boolean | null;

  certificateAvailable?: boolean | null;

  exemptionAvailable?: boolean | null;

  metadata?: Record<string, unknown>;
}