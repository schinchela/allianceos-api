/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * calculation.strategy.ts
 *
 * Package:
 * DTX-042
 */

import type {
  CalculationResult,
} from "./calculation.result";

import type {
  CalculationContext,
} from "./calculation.types";

export interface CalculationStrategy {
  calculate(
    context: CalculationContext,
  ): CalculationResult;
}