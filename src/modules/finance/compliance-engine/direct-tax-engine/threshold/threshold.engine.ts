/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * threshold.engine.ts
 *
 * Package:
 * DTX-031
 */

import type {
  IndiaDirectTaxThresholdStrategy,
  IndiaDirectTaxWithholdingCode,
} from "../providers/india/data";

import {
  StrategyRegistry,
} from "../../shared";

import type {
  ThresholdEvaluationResult,
} from "./threshold.result";

import type {
  ThresholdStrategy,
} from "./threshold.strategy";

import type {
  ThresholdEvaluationContext,
} from "./threshold.types";

export class ThresholdEngine {
  constructor(
    private readonly registry: StrategyRegistry<
      IndiaDirectTaxThresholdStrategy,
      ThresholdStrategy
    >,
  ) {}

  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    context: ThresholdEvaluationContext,
  ): ThresholdEvaluationResult {
    const strategy =
      this.registry.get(
        legislation.threshold.strategy,
      );

    return strategy.evaluate(
      legislation,
      context,
    );
  }
}