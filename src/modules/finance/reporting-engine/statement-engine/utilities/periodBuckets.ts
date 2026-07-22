import type { StatementPeriod } from "../types/statementEngine.types";
import { FinancialPeriods } from "./financialPeriods";

export class PeriodBuckets {
  static months(params: {
    fromYear: number;
    fromMonth: number;
    count: number;
    financialYearId?: string | null;
  }): StatementPeriod[] {
    const periods: StatementPeriod[] = [];

    for (let index = 0; index < params.count; index += 1) {
      const monthIndex = params.fromMonth - 1 + index;
      const year = params.fromYear + Math.floor(monthIndex / 12);
      const month = (monthIndex % 12) + 1;

      periods.push(
        FinancialPeriods.month({
          year,
          month,
          financialYearId: params.financialYearId ?? null,
        }),
      );
    }

    return periods;
  }

  static quarters(params: {
  fromYear: number;
  fromQuarter: number;
  count: number;
  financialYearId?: string | null;
}): StatementPeriod[] {
  const periods: StatementPeriod[] = [];

  for (let index = 0; index < params.count; index += 1) {
    const quarterIndex = params.fromQuarter - 1 + index;
    const year = params.fromYear + Math.floor(quarterIndex / 4);
    const quarter = (quarterIndex % 4) + 1;

    periods.push(
      FinancialPeriods.quarter({
        year,
        quarter,
        financialYearId: params.financialYearId ?? null,
      }),
    );
  }

  return periods;
}

static years(params: {
  fromYear: number;
  count: number;
  financialYearId?: string | null;
}): StatementPeriod[] {
  const periods: StatementPeriod[] = [];

  for (let index = 0; index < params.count; index += 1) {
    periods.push(
      FinancialPeriods.year({
        year: params.fromYear + index,
        financialYearId: params.financialYearId ?? null,
      }),
    );
  }

  return periods;
}
}