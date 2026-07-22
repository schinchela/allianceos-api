/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * threshold.strategy.ts
 *
 * Package:
 * DTX-031
 */

import type {
  IndiaDirectTaxWithholdingCode,
} from "../providers/india/data";

import type {
  ThresholdEvaluationResult,
} from "./threshold.result";

import type {
  ThresholdEvaluationContext,
} from "./threshold.types";

export interface ThresholdStrategy {
  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    context: ThresholdEvaluationContext,
  ): ThresholdEvaluationResult;
}