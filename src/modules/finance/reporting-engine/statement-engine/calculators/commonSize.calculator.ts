import type { CommonSizeValue } from "../types/statementEngine.types";
import { FinancialMath } from "../utilities/financialMath";
import { Percentage } from "../utilities/percentage";

export class CommonSizeCalculator {
  static calculate(
    value: number,
    baseValue: number,
  ): CommonSizeValue {
    const safeValue = FinancialMath.safeNumber(value);
    const safeBase = FinancialMath.safeNumber(baseValue);

    return {
      value: safeValue,
      baseValue: safeBase,
      percentage: Percentage.of(safeValue, safeBase),
    };
  }
}