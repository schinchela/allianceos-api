/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * higherRate.strategy.ts
 *
 * Package:
 * DTX-040
 */

import type {
  IndiaDirectTaxWithholdingCode,
} from "../providers/india/data";

import type {
  HigherRateResult,
} from "./higherRate.result";

import type {
  HigherRateContext,
} from "./higherRate.types";

export interface HigherRateStrategy {
  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    context: HigherRateContext,
  ): HigherRateResult;
}