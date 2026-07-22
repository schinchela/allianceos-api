import type { StatementPeriod } from "../types/statementEngine.types";

export class FinancialPeriods {
  static custom(params: {
    id: string;
    label: string;
    fromDate: string;
    toDate: string;
    financialYearId?: string | null;
  }): StatementPeriod {
    return {
      id: params.id,
      label: params.label,
      type: "CUSTOM",
      fromDate: params.fromDate,
      toDate: params.toDate,
      financialYearId: params.financialYearId ?? null,
    };
  }

  static month(params: {
    year: number;
    month: number;
    financialYearId?: string | null;
  }): StatementPeriod {
    const fromDate = new Date(Date.UTC(params.year, params.month - 1, 1));
    const toDate = new Date(Date.UTC(params.year, params.month, 0));

    return {
      id: `${params.year}-${String(params.month).padStart(2, "0")}`,
      label: `${params.year}-${String(params.month).padStart(2, "0")}`,
      type: "MONTH",
      fromDate: fromDate.toISOString().slice(0, 10),
      toDate: toDate.toISOString().slice(0, 10),
      financialYearId: params.financialYearId ?? null,
    };
  }

  static quarter(params: {
  year: number;
  quarter: number;
  financialYearId?: string | null;
}): StatementPeriod {
  const startMonth = (params.quarter - 1) * 3 + 1;
  const endMonth = startMonth + 2;

  const fromDate = new Date(Date.UTC(params.year, startMonth - 1, 1));
  const toDate = new Date(Date.UTC(params.year, endMonth, 0));

  return {
    id: `${params.year}-Q${params.quarter}`,
    label: `${params.year} Q${params.quarter}`,
    type: "QUARTER",
    fromDate: fromDate.toISOString().slice(0, 10),
    toDate: toDate.toISOString().slice(0, 10),
    financialYearId: params.financialYearId ?? null,
  };
}

static year(params: {
  year: number;
  financialYearId?: string | null;
}): StatementPeriod {
  const fromDate = new Date(Date.UTC(params.year, 0, 1));
  const toDate = new Date(Date.UTC(params.year, 11, 31));

  return {
    id: `${params.year}`,
    label: `${params.year}`,
    type: "YEAR",
    fromDate: fromDate.toISOString().slice(0, 10),
    toDate: toDate.toISOString().slice(0, 10),
    financialYearId: params.financialYearId ?? null,
  };
}

}