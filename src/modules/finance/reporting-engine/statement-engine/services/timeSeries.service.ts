import type { FinanceReportFilter } from "../../entities/reporting.types";
import type {
  StatementColumn,
  StatementPeriod,
  StatementRow,
} from "../types/statementEngine.types";
import {
  buildMonthlyReports,
  buildTimeSeriesColumns,
  buildTimeSeriesRows,
  timeSeriesPeriodLabel,
  type TimeSeriesColumnInput,
  type TimeSeriesReportItem,
  buildQuarterlyReports,
  buildYearlyReports,
} from "../utilities/timeSeriesRows";

export class TimeSeriesService {
  async buildMonthlyReports<TReport>(params: {
    filters: FinanceReportFilter;
    fetchReport: (params: {
      filters: FinanceReportFilter;
      period: StatementPeriod;
    }) => Promise<TReport>;
  }): Promise<TimeSeriesReportItem<TReport>[]> {
    return buildMonthlyReports(params);
  }

  buildRows<TReport>(params: {
    reports: TimeSeriesReportItem<TReport>[];
    mapValues: (report: TReport) => StatementRow["values"];
  }): StatementRow[] {
    return buildTimeSeriesRows(params);
  }

  buildColumns(columns: TimeSeriesColumnInput[]): StatementColumn[] {
    return buildTimeSeriesColumns(columns);
  }

  periodLabel(periods: StatementPeriod[]): string | null {
    return timeSeriesPeriodLabel(periods);
  }

  latest<TReport>(
    reports: TimeSeriesReportItem<TReport>[],
  ): TimeSeriesReportItem<TReport> | null {
    return reports.length > 0 ? reports[reports.length - 1] : null;
  }

  sum(values: number[]): number {
    return values.reduce((total, value) => total + Number(value || 0), 0);
  }

  average(values: number[]): number {
    if (values.length === 0) {
      return 0;
    }

    return this.sum(values) / values.length;
  }

async buildQuarterlyReports<TReport>(params: {
  filters: FinanceReportFilter;
  fetchReport: (params: {
    filters: FinanceReportFilter;
    period: StatementPeriod;
  }) => Promise<TReport>;
}): Promise<TimeSeriesReportItem<TReport>[]> {
  return buildQuarterlyReports(params);
}

async buildYearlyReports<TReport>(params: {
  filters: FinanceReportFilter;
  fetchReport: (params: {
    filters: FinanceReportFilter;
    period: StatementPeriod;
  }) => Promise<TReport>;
}): Promise<TimeSeriesReportItem<TReport>[]> {
  return buildYearlyReports(params);
}
}

export const timeSeriesService = new TimeSeriesService();