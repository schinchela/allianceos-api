/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * rate.engine.ts
 *
 * Package:
 * DTX-032
 */

import {
  StrategyRegistry,
} from "../../shared";

import type {
  IndiaDirectTaxRateStrategy,
  IndiaDirectTaxWithholdingCode,
} from "../providers/india/data";

import type {
  RateStrategy,
} from "./rate.strategy";

import type {
  RateEvaluationContext,
} from "./rate.types";

import type {
  RateEvaluationResult,
} from "./rate.result";

export class RateEngine {
  constructor(
    private readonly registry: StrategyRegistry<
      IndiaDirectTaxRateStrategy,
      RateStrategy
    >,
  ) {}

  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    context: RateEvaluationContext,
  ): RateEvaluationResult {
    return this.registry
      .get(
        legislation.rate.strategy,
      )
      .evaluate(
        legislation,
        context,
      );
  }
}