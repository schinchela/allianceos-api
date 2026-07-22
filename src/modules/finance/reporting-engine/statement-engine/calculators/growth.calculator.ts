import type { GrowthValue } from "../types/statementEngine.types";
import { FinancialMath } from "../utilities/financialMath";
import { Percentage } from "../utilities/percentage";

export class GrowthCalculator {
  static calculate(previousValue: number, currentValue: number): GrowthValue {
    const safePrevious = FinancialMath.safeNumber(previousValue);
    const safeCurrent = FinancialMath.safeNumber(currentValue);
    const growth = FinancialMath.round(safeCurrent - safePrevious);

    return {
      previousValue: safePrevious,
      currentValue: safeCurrent,
      growth,
      growthPercentage: Percentage.change(safeCurrent, safePrevious),
    };
  }
}