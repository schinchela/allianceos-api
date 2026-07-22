import type { VarianceValue } from "../types/statementEngine.types";
import { FinancialMath } from "../utilities/financialMath";
import { Percentage } from "../utilities/percentage";

export class VarianceCalculator {
  static calculate(
    baseValue: number,
    comparisonValue: number,
  ): VarianceValue {
    const safeBase = FinancialMath.safeNumber(baseValue);
    const safeComparison = FinancialMath.safeNumber(comparisonValue);
    const variance = FinancialMath.round(safeComparison - safeBase);

    return {
      baseValue: safeBase,
      comparisonValue: safeComparison,
      variance,
      variancePercentage: Percentage.change(safeComparison, safeBase),
    };
  }
}