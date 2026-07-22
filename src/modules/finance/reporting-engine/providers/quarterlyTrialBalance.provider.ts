import type {
  FinanceReportFilter,
  TrialBalanceReport,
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

type QuarterlyTrialBalanceReport = {
  reportInfo: {
    code: "QUARTERLY_TRIAL_BALANCE";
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
    totalQuarters: number;
    totalDebit: number;
    totalCredit: number;
    difference: number;
    isBalanced: boolean;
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

export class QuarterlyTrialBalanceProvider
  implements ReportingProvider<QuarterlyTrialBalanceReport>
{
  readonly definition: ReportProviderDefinition = {
    code: "QUARTERLY_TRIAL_BALANCE",
    title: "Quarterly Trial Balance",
    description:
      "Shows trial balance totals quarter-wise for the selected financial period.",
    supportsExport: true,
    supportsPrint: true,
    filters: [
      { key: "financialYearId", label: "Financial Year", type: "financialYear", required: false },
      { key: "fromDate", label: "Start Date", type: "date", required: false },
      { key: "toDate", label: "End Date", type: "date", required: false },
    ],
  };

  constructor(private readonly repository: ReportingRepository) {}

  async generate(
    context: ReportProviderContext,
  ): Promise<QuarterlyTrialBalanceReport> {
    const reports =
      await timeSeriesService.buildQuarterlyReports<TrialBalanceReport>({
        filters: context.filters,
        fetchReport: async ({ filters }) =>
          this.repository.getTrialBalance({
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
        totalDebit: report.summary.totalDebit,
        totalCredit: report.summary.totalCredit,
        difference: report.summary.difference,
      }),
    });

    const totalDebit = timeSeriesService.sum(
      reports.map((item) => item.report.summary.totalDebit),
    );

    const totalCredit = timeSeriesService.sum(
      reports.map((item) => item.report.summary.totalCredit),
    );

    const difference = totalDebit - totalCredit;
    const isBalanced = Math.abs(difference) <= 0.005;

    return {
      reportInfo: {
        code: "QUARTERLY_TRIAL_BALANCE",
        title: "Quarterly Trial Balance",
        organizationId: context.organizationId,
        financialYearId: context.filters.financialYearId ?? null,
        period: timeSeriesService.periodLabel(
          reports.map((item) => item.period),
        ),
        generatedAt: context.generatedAt,
        generatedBy: null,
        currency: "INR",
        isBalanced,
      },
      filters: context.filters,
      summary: {
        totalQuarters: reports.length,
        totalDebit,
        totalCredit,
        difference,
        isBalanced,
      },
      data: StatementEngine.createResult({
        columns: timeSeriesService.buildColumns([
          { key: "totalDebit", label: "Total Debit" },
          { key: "totalCredit", label: "Total Credit" },
          { key: "difference", label: "Difference" },
        ]),
        rows,
        data: { reports },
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