import type { RatioResult } from "../types/statementEngine.types";

import { FinancialMath } from "../utilities/financialMath";

export class RatioCalculator {
  static calculate(
    code: string,
    name: string,
    category: string,
    numerator: number,
    denominator: number,
  ): RatioResult {
    const ratio = FinancialMath.safeDivide(
      numerator,
      denominator,
      4,
    );

    return {
      code,
      name,
      category,
      numerator,
      denominator,
      value: ratio,
      displayValue:
        ratio === null
          ? "N/A"
          : FinancialMath.round(ratio, 2).toFixed(2),
    };
  }
}