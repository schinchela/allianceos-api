/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * directTaxCalculation.types.ts
 *
 * Package:
 * DTX-019
 */

import type {
  ComplianceCalculationInput,
} from "../../../entities";

import type {
  DirectTaxClassification,
  DirectTaxThresholdResult,
} from "../../entities";

import type {
  DirectTaxRateResult,
} from "../../rate";

export type DirectTaxCalculationStatus =
  | "NOT_EVALUATED"
  | "CALCULATION_NOT_APPLICABLE"
  | "CALCULATED";

export interface DirectTaxCalculationResult {
  status: DirectTaxCalculationStatus;

  calculationApplicable: boolean;

  taxableAmount: number;

  ratePercent?: number | null;

  taxAmount: number;

  currencyCode?: string | null;

  reason: string;

  metadata?: Record<string, unknown>;
}

export interface DirectTaxCalculationInput {
  input: ComplianceCalculationInput;

  classification?: DirectTaxClassification;

  threshold?: DirectTaxThresholdResult;

  rate?: DirectTaxRateResult;
}