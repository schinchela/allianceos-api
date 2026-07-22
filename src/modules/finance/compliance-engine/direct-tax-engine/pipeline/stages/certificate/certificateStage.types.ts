/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Pipeline
 *
 * File:
 * certificateStage.types.ts
 *
 * Package:
 * DTX-048B
 */

import type {
  ComplianceCalculationInput,
} from "../../../../entities";

import type {
  DirectTaxClassification,
  DirectTaxThresholdResult,
} from "../../../entities";

import type {
  CertificateValidationResult,
} from "../../../certificates";

export interface CertificateStageInput {
  input: ComplianceCalculationInput;

  classification: DirectTaxClassification;

  threshold: DirectTaxThresholdResult;
}

export interface CertificateStageOutput {
  certificateEvaluated: boolean;

  certificateApplicable: boolean;

  validationResult?: CertificateValidationResult;

  reason: string;

  metadata?: Record<string, unknown>;
}