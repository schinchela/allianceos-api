/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * directTaxDecision.types.ts
 *
 * Package:
 * DTX-001
 */

import type {
  ComplianceCalculationInput,
} from "../../entities";

import type {
  DirectTaxResult,
} from "./directTax.types";

export type DirectTaxDecisionStatus =
  | "SUCCESS"
  | "NO_RULE_MATCHED"
  | "ERROR";

export interface DirectTaxDecision {
  status: DirectTaxDecisionStatus;

  input: ComplianceCalculationInput;

  result: DirectTaxResult;

  explanation: string[];

  legalBasis: string[];

  trace: unknown[];

  metadata?: Record<string, unknown>;
}