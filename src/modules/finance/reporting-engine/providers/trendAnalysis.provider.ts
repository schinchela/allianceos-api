import type { FinanceReportFilter } from "../entities/reporting.types";
import type { ReportingRepository } from "../repositories/reporting.repository";
import type {
  ReportProviderContext,
  ReportProviderDefinition,
  ReportingProvider,
} from "./reporting.provider";

import {
  FinancialPeriods,
  StatementEngine,
  TrendCalculator,
} from "../statement-engine";

type TrendAnalysisReport = {
  reportInfo: {
    code: "TREND_ANALYSIS";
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
    totalPeriods: number;
    latestIncome: number;
    latestExpense: number;
    latestNetProfit: number;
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

export class TrendAnalysisProvider
  implements ReportingProvider<TrendAnalysisReport>
{
  readonly definition: ReportProviderDefinition = {
    code: "TREND_ANALYSIS",
    title: "Trend Analysis",
    description:
      "Shows income, expense, and net profit trends across reporting periods.",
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
        label: "From Date",
        type: "date",
        required: false,
      },
      {
        key: "toDate",
        label: "To Date",
        type: "date",
        required: false,
      },
    ],
  };

  constructor(private readonly repository: ReportingRepository) {}

  async generate(context: ReportProviderContext): Promise<TrendAnalysisReport> {
    const filters = context.filters;

    const period = FinancialPeriods.custom({
      id: "selected-period",
      label:
        filters.fromDate && filters.toDate
          ? `${filters.fromDate} to ${filters.toDate}`
          : "Selected Period",
      fromDate: filters.fromDate ?? "1900-01-01",
      toDate: filters.toDate ?? "2999-12-31",
      financialYearId: filters.financialYearId ?? null,
    });

    const profitAndLoss = await this.repository.getProfitAndLoss({
      tenantId: context.tenantId,
      financeTenantId: context.financeTenantId,
      organizationId: context.organizationId,
      filters,
      generatedAt: context.generatedAt,
    });

    const incomeTrend = TrendCalculator.calculate([
      {
        period,
        value: profitAndLoss.summary.totalIncome,
      },
    ]);

    const expenseTrend = TrendCalculator.calculate([
      {
        period,
        value: profitAndLoss.summary.totalExpense,
      },
    ]);

    const profitTrend = TrendCalculator.calculate([
      {
        period,
        value: profitAndLoss.summary.netProfit,
      },
    ]);

    return {
      reportInfo: {
        code: "TREND_ANALYSIS",
        title: "Trend Analysis",
        organizationId: context.organizationId,
        financialYearId: filters.financialYearId ?? null,
        period: profitAndLoss.reportInfo.period,
        generatedAt: context.generatedAt,
        generatedBy: null,
        currency: "INR",
        isBalanced: null,
      },
      filters,
      summary: {
        totalPeriods: 1,
        latestIncome: profitAndLoss.summary.totalIncome,
        latestExpense: profitAndLoss.summary.totalExpense,
        latestNetProfit: profitAndLoss.summary.netProfit,
      },
      data: StatementEngine.createResult({
        columns: [
          {
            key: "income",
            label: "Income",
            valueType: "AMOUNT",
          },
          {
            key: "expense",
            label: "Expense",
            valueType: "AMOUNT",
          },
          {
            key: "netProfit",
            label: "Net Profit",
            valueType: "AMOUNT",
          },
        ],
        rows: [
          {
            key: period.id,
            label: period.label,
            values: {
              income: profitAndLoss.summary.totalIncome,
              expense: profitAndLoss.summary.totalExpense,
              netProfit: profitAndLoss.summary.netProfit,
            },
          },
        ],
        data: {
          incomeTrend,
          expenseTrend,
          profitTrend,
          profitAndLoss,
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