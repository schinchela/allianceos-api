import type {
  BalanceSheetReport,
  FinanceReportFilter,
} from "../entities/reporting.types";
import type { ReportingRepository } from "../repositories/reporting.repository";
import type {
  ReportProviderContext,
  ReportProviderDefinition,
  ReportingProvider,
} from "./reporting.provider";

import {
  StatementEngine,
  timeSeriesService,
} from "../statement-engine";

type MonthlyBalanceSheetReport = {
  reportInfo: {
    code: "MONTHLY_BALANCE_SHEET";
    title: string;
    organizationId: string;
    financialYearId: string | null;
    period: string | null;
    generatedAt: string;
    generatedBy: string | null;
    currency: string;
    isBalanced: boolean | null;
  };
  filters: FinanceReportFilter;
  summary: {
    totalMonths: number;
    averageAssets: number;
    averageLiabilities: number;
    averageEquity: number;
    latestAssets: number;
    latestLiabilities: number;
    latestEquity: number;
  };
  data: ReturnType<typeof StatementEngine.createResult>;
  capabilities: {
    pdf: boolean;
    excel: boolean;
    csv: boolean;
    print: boolean;
    drillDown: boolean;
  };
};

export class MonthlyBalanceSheetProvider
  implements ReportingProvider<MonthlyBalanceSheetReport>
{
  readonly definition: ReportProviderDefinition = {
    code: "MONTHLY_BALANCE_SHEET",
    title: "Monthly Balance Sheet",
    description:
      "Shows balance sheet totals month-wise for the selected financial period.",
    supportsExport: true,
    supportsPrint: true,
    filters: [
      {
        key: "financialYearId",
        label: "Financial Year",
        type: "financialYear",
        required: false,
      },
      {
        key: "fromDate",
        label: "Start Date",
        type: "date",
        required: false,
      },
      {
        key: "toDate",
        label: "End Date",
        type: "date",
        required: false,
      },
    ],
  };

  constructor(private readonly repository: ReportingRepository) {}

  async generate(
    context: ReportProviderContext,
  ): Promise<MonthlyBalanceSheetReport> {
    const reports = await timeSeriesService.buildMonthlyReports<BalanceSheetReport>({
      filters: context.filters,
      fetchReport: async ({ filters }) =>
        this.repository.getBalanceSheet({
          tenantId: context.tenantId,
          financeTenantId: context.financeTenantId,
          organizationId: context.organizationId,
          filters,
          generatedAt: context.generatedAt,
        }),
    });

    const rows = timeSeriesService.buildRows({
      reports,
      mapValues: (report) => ({
        assets: report.summary.totalAssets,
        liabilities: report.summary.totalLiabilities,
        equity: report.summary.totalEquity,
        difference: report.summary.difference,
      }),
    });

    const latest = timeSeriesService.latest(reports)?.report ?? null;

    return {
      reportInfo: {
        code: "MONTHLY_BALANCE_SHEET",
        title: "Monthly Balance Sheet",
        organizationId: context.organizationId,
        financialYearId: context.filters.financialYearId ?? null,
        period: timeSeriesService.periodLabel(
          reports.map((item) => item.period),
        ),
        generatedAt: context.generatedAt,
        generatedBy: null,
        currency: "INR",
        isBalanced: null,
      },
      filters: context.filters,
      summary: {
        totalMonths: reports.length,
        averageAssets: timeSeriesService.average(
          reports.map((item) => item.report.summary.totalAssets),
        ),
        averageLiabilities: timeSeriesService.average(
          reports.map((item) => item.report.summary.totalLiabilities),
        ),
        averageEquity: timeSeriesService.average(
          reports.map((item) => item.report.summary.totalEquity),
        ),
        latestAssets: latest?.summary.totalAssets ?? 0,
        latestLiabilities: latest?.summary.totalLiabilities ?? 0,
        latestEquity: latest?.summary.totalEquity ?? 0,
      },
      data: StatementEngine.createResult({
        columns: timeSeriesService.buildColumns([
          {
            key: "assets",
            label: "Assets",
          },
          {
            key: "liabilities",
            label: "Liabilities",
          },
          {
            key: "equity",
            label: "Equity",
          },
          {
            key: "difference",
            label: "Difference",
          },
        ]),
        rows,
        data: {
          reports,
        },
      }),
      capabilities: {
        pdf: true,
        excel: true,
        csv: true,
        print: true,
        drillDown: true,
      },
    };
  }
}