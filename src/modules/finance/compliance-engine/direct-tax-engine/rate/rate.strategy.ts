/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * rate.strategy.ts
 *
 * Package:
 * DTX-032
 */

import type {
  IndiaDirectTaxWithholdingCode,
} from "../providers/india/data";

import type {
  RateEvaluationContext,
} from "./rate.types";

import type {
  RateEvaluationResult,
} from "./rate.result";

export interface RateStrategy {
  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    context: RateEvaluationContext,
  ): RateEvaluationResult;
}