import type {
  FinanceReportFilter,
} from "../../entities/reporting.types";
import type {
  StatementColumn,
  StatementPeriod,
  StatementRow,
} from "../types/statementEngine.types";
import { PeriodBuckets } from "./periodBuckets";

export type TimeSeriesReportItem<TReport> = {
  period: StatementPeriod;
  report: TReport;
};

export function parseTimeSeriesStartDate(filters: FinanceReportFilter): {
  year: number;
  month: number;
} {
  const source =
    filters.fromDate ??
    filters.toDate ??
    new Date().toISOString().slice(0, 10);

  const [yearText, monthText] = source.split("-");

  return {
    year: Number(yearText),
    month: Number(monthText),
  };
}

export function buildMonthlyPeriods(filters: FinanceReportFilter): StatementPeriod[] {
  const start = parseTimeSeriesStartDate(filters);

  return PeriodBuckets.months({
    fromYear: start.year,
    fromMonth: start.month,
    count: 12,
    financialYearId: filters.financialYearId ?? null,
  });
}

export async function buildMonthlyReports<TReport>(params: {
  filters: FinanceReportFilter;
  fetchReport: (params: {
    filters: FinanceReportFilter;
    period: StatementPeriod;
  }) => Promise<TReport>;
}): Promise<TimeSeriesReportItem<TReport>[]> {
  const periods = buildMonthlyPeriods(params.filters);
  const reports: TimeSeriesReportItem<TReport>[] = [];

  for (const period of periods) {
    reports.push({
      period,
      report: await params.fetchReport({
        period,
        filters: {
          ...params.filters,
          fromDate: period.fromDate,
          toDate: period.toDate,
        },
      }),
    });
  }

  return reports;
}

export function buildTimeSeriesRows<TReport>(params: {
  reports: TimeSeriesReportItem<TReport>[];
  mapValues: (report: TReport) => StatementRow["values"];
}): StatementRow[] {
  return params.reports.map(({ period, report }) => ({
    key: period.id,
    label: period.label,
    values: params.mapValues(report),
  }));
}

export function timeSeriesPeriodLabel(periods: StatementPeriod[]): string | null {
  if (periods.length === 0) {
    return null;
  }

  return `${periods[0].label} to ${periods[periods.length - 1].label}`;
}

export function average(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }

  return values.reduce((sum, value) => sum + Number(value || 0), 0) / values.length;
}

export type TimeSeriesColumnInput = {
  key: string;
  label: string;
  valueType?: StatementColumn["valueType"];
};

export function buildTimeSeriesColumns(
  columns: TimeSeriesColumnInput[],
): StatementColumn[] {
  return columns.map((column) => ({
    key: column.key,
    label: column.label,
    valueType: column.valueType ?? "AMOUNT",
  }));
}

export function parseTimeSeriesStartQuarter(filters: FinanceReportFilter): {
  year: number;
  quarter: number;
} {
  const source =
    filters.fromDate ??
    filters.toDate ??
    new Date().toISOString().slice(0, 10);

  const [yearText, monthText] = source.split("-");
  const month = Number(monthText);

  return {
    year: Number(yearText),
    quarter: Math.floor((month - 1) / 3) + 1,
  };
}

export function buildQuarterlyPeriods(filters: FinanceReportFilter): StatementPeriod[] {
  const start = parseTimeSeriesStartQuarter(filters);

  return PeriodBuckets.quarters({
    fromYear: start.year,
    fromQuarter: start.quarter,
    count: 4,
    financialYearId: filters.financialYearId ?? null,
  });
}

export async function buildQuarterlyReports<TReport>(params: {
  filters: FinanceReportFilter;
  fetchReport: (params: {
    filters: FinanceReportFilter;
    period: StatementPeriod;
  }) => Promise<TReport>;
}): Promise<TimeSeriesReportItem<TReport>[]> {
  const periods = buildQuarterlyPeriods(params.filters);
  const reports: TimeSeriesReportItem<TReport>[] = [];

  for (const period of periods) {
    reports.push({
      period,
      report: await params.fetchReport({
        period,
        filters: {
          ...params.filters,
          fromDate: period.fromDate,
          toDate: period.toDate,
        },
      }),
    });
  }

  return reports;
}

export function parseTimeSeriesStartYear(filters: FinanceReportFilter): {
  year: number;
} {
  const source =
    filters.fromDate ??
    filters.toDate ??
    new Date().toISOString().slice(0, 10);

  const [yearText] = source.split("-");

  return {
    year: Number(yearText),
  };
}

export function buildYearlyPeriods(filters: FinanceReportFilter): StatementPeriod[] {
  const start = parseTimeSeriesStartYear(filters);

  return PeriodBuckets.years({
    fromYear: start.year,
    count: 5,
    financialYearId: filters.financialYearId ?? null,
  });
}

export async function buildYearlyReports<TReport>(params: {
  filters: FinanceReportFilter;
  fetchReport: (params: {
    filters: FinanceReportFilter;
    period: StatementPeriod;
  }) => Promise<TReport>;
}): Promise<TimeSeriesReportItem<TReport>[]> {
  const periods = buildYearlyPeriods(params.filters);
  const reports: TimeSeriesReportItem<TReport>[] = [];

  for (const period of periods) {
    reports.push({
      period,
      report: await params.fetchReport({
        period,
        filters: {
          ...params.filters,
          fromDate: period.fromDate,
          toDate: period.toDate,
        },
      }),
    });
  }

  return reports;
}