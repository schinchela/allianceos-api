/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * directTaxThreshold.types.ts
 *
 * Package:
 * DTX-013
 */

import type {
  ComplianceCalculationInput,
} from "../../../entities";

import type {
  DirectTaxClassification,
  DirectTaxThresholdResult,
} from "../../entities";

export interface DirectTaxThresholdProviderInfo {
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

export interface DirectTaxThresholdEvaluationInput {
  input: ComplianceCalculationInput;

  classification?: DirectTaxClassification;
}

export interface DirectTaxThresholdProvider {
  readonly info: DirectTaxThresholdProviderInfo;

  supports(
    input: DirectTaxThresholdEvaluationInput,
  ): boolean;

  evaluate(
    input: DirectTaxThresholdEvaluationInput,
  ): DirectTaxThresholdResult;
}