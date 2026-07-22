import type {
  DirectTaxCalculationInput,
  DirectTaxCalculationResult,
} from "../entities";

import {
  DirectTaxCalculationEngine,
} from "../engine";

export class DirectTaxCalculationService {
  private readonly engine =
    new DirectTaxCalculationEngine();

  calculate(
    input: DirectTaxCalculationInput,
  ): DirectTaxCalculationResult {
    return this.engine.calculate(input);
  }
}