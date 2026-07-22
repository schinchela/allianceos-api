/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * calculation.bootstrap.ts
 *
 * Package:
 * DTX-042
 */

import {
  CalculationEngine,
} from "./calculation.engine";

import {
  NoCalculationStrategy,
  StandardCalculationStrategy,
} from "./strategies";

export const calculationEngine =
  new CalculationEngine(
    new StandardCalculationStrategy(),
    new NoCalculationStrategy(),
  );