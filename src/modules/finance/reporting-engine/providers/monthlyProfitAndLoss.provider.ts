import type {
  FinanceReportFilter,
  ProfitAndLossReport,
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

type MonthlyProfitAndLossReport = {
  reportInfo: {
    code: "MONTHLY_PROFIT_AND_LOSS";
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
    totalIncome: number;
    totalExpense: number;
    netProfit: number;
    averageIncome: number;
    averageExpense: number;
    averageNetProfit: number;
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

export class MonthlyProfitAndLossProvider
  implements ReportingProvider<MonthlyProfitAndLossReport>
{
  readonly definition: ReportProviderDefinition = {
    code: "MONTHLY_PROFIT_AND_LOSS",
    title: "Monthly Profit & Loss",
    description:
      "Shows income, expenses, and net profit month-wise for the selected financial period.",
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
  ): Promise<MonthlyProfitAndLossReport> {
    const reports = await timeSeriesService.buildMonthlyReports<ProfitAndLossReport>({
      filters: context.filters,
      fetchReport: async ({ filters }) =>
        this.repository.getProfitAndLoss({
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
        income: report.summary.totalIncome,
        expense: report.summary.totalExpense,
        netProfit: report.summary.netProfit,
      }),
    });

    const incomeValues = reports.map(
      (item) => item.report.summary.totalIncome,
    );
    const expenseValues = reports.map(
      (item) => item.report.summary.totalExpense,
    );
    const netProfitValues = reports.map(
      (item) => item.report.summary.netProfit,
    );

    const totalIncome = timeSeriesService.sum(incomeValues);
    const totalExpense = timeSeriesService.sum(expenseValues);
    const netProfit = timeSeriesService.sum(netProfitValues);

    return {
      reportInfo: {
        code: "MONTHLY_PROFIT_AND_LOSS",
        title: "Monthly Profit & Loss",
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
        totalIncome,
        totalExpense,
        netProfit,
        averageIncome: timeSeriesService.average(incomeValues),
        averageExpense: timeSeriesService.average(expenseValues),
        averageNetProfit: timeSeriesService.average(netProfitValues),
      },
      data: StatementEngine.createResult({
        columns: timeSeriesService.buildColumns([
          {
            key: "income",
            label: "Income",
          },
          {
            key: "expense",
            label: "Expense",
          },
          {
            key: "netProfit",
            label: "Net Profit",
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