/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * directTaxRate.types.ts
 *
 * Package:
 * DTX-018
 */

import type {
  ComplianceCalculationInput,
} from "../../../entities";

import type {
  DirectTaxClassification,
  DirectTaxThresholdResult,
} from "../../entities";

export type DirectTaxRateStatus =
  | "NOT_EVALUATED"
  | "NO_RATE_CONFIGURED"
  | "RATE_NOT_APPLICABLE"
  | "RATE_APPLICABLE";

export interface DirectTaxRateResult {
  status: DirectTaxRateStatus;

  rateApplicable: boolean;

  ratePercent?: number | null;

  currencyCode?: string | null;

  reason: string;

  metadata?: Record<string, unknown>;
}

export interface DirectTaxRateProviderInfo {
  providerCode: string;
  providerName: string;
  countryCode: string;
  lawCode: string;
  lawVersion: string;
  effectiveFrom: string;
  effectiveTo?: string | null;
  priority: number;
  enabled: boolean;
}

export interface DirectTaxRateEvaluationInput {
  input: ComplianceCalculationInput;

  classification?: DirectTaxClassification;

  threshold?: DirectTaxThresholdResult;
}

export interface DirectTaxRateProvider {
  readonly info: DirectTaxRateProviderInfo;

  supports(
    input: DirectTaxRateEvaluationInput,
  ): boolean;

  determine(
    input: DirectTaxRateEvaluationInput,
  ): DirectTaxRateResult;
}