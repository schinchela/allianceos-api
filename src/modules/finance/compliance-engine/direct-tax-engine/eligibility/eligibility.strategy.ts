/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * eligibility.strategy.ts
 *
 * Package:
 * DTX-037
 */

import type {
  IndiaDirectTaxWithholdingCode,
} from "../providers/india/data";

import type {
  EligibilityResult,
} from "./eligibility.result";

import type {
  EligibilityContext,
} from "./eligibility.types";

export interface EligibilityStrategy {
  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    context: EligibilityContext,
  ): EligibilityResult;
}