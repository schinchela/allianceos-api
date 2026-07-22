import type {
  StatementPeriod,
  TrendPoint,
} from "../types/statementEngine.types";

import { FinancialMath } from "../utilities/financialMath";
import { Percentage } from "../utilities/percentage";

export class TrendCalculator {
  static calculate(
    periods: Array<{
      period: StatementPeriod;
      value: number;
    }>,
  ): TrendPoint[] {
    const result: TrendPoint[] = [];

    let previous: number | null = null;

    for (const item of periods) {
      const current = FinancialMath.safeNumber(item.value);

      result.push({
        period: item.period,
        value: current,
        changeFromPrevious:
          previous === null
            ? null
            : FinancialMath.round(current - previous),
        changePercentageFromPrevious:
          previous === null
            ? null
            : Percentage.change(current, previous),
      });

      previous = current;
    }

    return result;
  }
}