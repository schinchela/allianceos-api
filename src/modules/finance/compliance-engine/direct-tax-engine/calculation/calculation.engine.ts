/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * calculation.engine.ts
 *
 * Package:
 * DTX-042
 */

import type {
  CalculationResult,
} from "./calculation.result";

import type {
  CalculationStrategy,
} from "./calculation.strategy";

import type {
  CalculationContext,
} from "./calculation.types";

export class CalculationEngine {
  constructor(
    private readonly standardStrategy: CalculationStrategy,
    private readonly noCalculationStrategy: CalculationStrategy,
  ) {}

  calculate(
    context: CalculationContext,
  ): CalculationResult {
    if (
      context.effectiveRatePercent === null ||
      context.effectiveRatePercent === undefined
    ) {
      return this.noCalculationStrategy.calculate(
        context,
      );
    }

    if (context.taxableAmount <= 0) {
      return this.noCalculationStrategy.calculate(
        context,
      );
    }

    return this.standardStrategy.calculate(
      context,
    );
  }
}