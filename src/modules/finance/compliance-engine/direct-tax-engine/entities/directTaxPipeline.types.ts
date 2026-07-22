/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * directTaxPipeline.types.ts
 *
 * Package:
 * DTX-043
 */

import type {
  DirectTaxClassification,
} from "./directTax.types";

import type {
  IndiaDirectTaxWithholdingCode,
} from "../providers/india/data";

import type {
  EligibilityResult,
} from "../eligibility";

import type {
  ReliefResult,
} from "../relief";

import type {
  HigherRateResult,
} from "../higher-rate";

import type {
  EffectiveRateResult,
} from "../effective-rate";

export type DirectTaxPipelineStage =
  | "MAPPING_STARTED"
  | "MAPPING_COMPLETED"
  | "CLASSIFICATION_STARTED"
  | "CLASSIFICATION_COMPLETED"
  | "LEGISLATION_RESOLVED"
  | "ELIGIBILITY_EVALUATED"
  | "THRESHOLD_EVALUATED"
  | "CERTIFICATE_EVALUATED"
  | "RATE_DETERMINED"
  | "RELIEF_EVALUATED"
  | "HIGHER_RATE_EVALUATED"
  | "EFFECTIVE_RATE_DETERMINED"
  | "CALCULATION_COMPLETED"
  | "PROVIDER_SELECTED"
  | "RULE_ENGINE_EXECUTED"
  | "RULE_EVALUATED"
  | "NO_RULE_MATCHED"
  | "RESULT_CREATED";

export interface DirectTaxPipelineTraceEntry {
  stage: DirectTaxPipelineStage;

  code: string;

  message: string;

  metadata?: Record<string, unknown>;
}

export interface DirectTaxPipelineContext {
  classification?: DirectTaxClassification;

  legislation?: IndiaDirectTaxWithholdingCode;

  eligibility?: EligibilityResult;

  relief?: ReliefResult;

  higherRate?: HigherRateResult;

  effectiveRate?: EffectiveRateResult;

  trace: DirectTaxPipelineTraceEntry[];

  metadata: Record<string, unknown>;

  explanation: string[];

  legalBasis: string[];
}