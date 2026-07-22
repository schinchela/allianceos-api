import type {
  BalanceSheetReport,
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
  RatioCalculator,
  StatementEngine,
} from "../statement-engine";

type RatioAnalysisSummary = {
  totalRatios: number;
  liquidityRatios: number;
  profitabilityRatios: number;
  leverageRatios: number;
};

type RatioAnalysisReport = {
  reportInfo: {
    code: "RATIO_ANALYSIS";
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
  summary: RatioAnalysisSummary;
  data: ReturnType<typeof StatementEngine.createResult>;
  capabilities: {
    pdf: boolean;
    excel: boolean;
    csv: boolean;
    print: boolean;
    drillDown: boolean;
  };
};

function getAssets(report: BalanceSheetReport): number {
  return Number(report.summary.totalAssets || 0);
}

function getLiabilities(report: BalanceSheetReport): number {
  return Number(report.summary.totalLiabilities || 0);
}

function getEquity(report: BalanceSheetReport): number {
  return Number(report.summary.totalEquity || 0);
}

function getIncome(report: ProfitAndLossReport): number {
  return Number(report.summary.totalIncome || 0);
}

function getExpense(report: ProfitAndLossReport): number {
  return Number(report.summary.totalExpense || 0);
}

function getNetProfit(report: ProfitAndLossReport): number {
  return Number(report.summary.netProfit || 0);
}

export class RatioAnalysisProvider
  implements ReportingProvider<RatioAnalysisReport>
{
  readonly definition: ReportProviderDefinition = {
    code: "RATIO_ANALYSIS",
    title: "Ratio Analysis",
    description:
      "Calculates liquidity, profitability, and leverage ratios from financial statements.",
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

  async generate(context: ReportProviderContext): Promise<RatioAnalysisReport> {
    const balanceSheet = await this.repository.getBalanceSheet({
      tenantId: context.tenantId,
      financeTenantId: context.financeTenantId,
      organizationId: context.organizationId,
      filters: context.filters,
      generatedAt: context.generatedAt,
    });

    const profitAndLoss = await this.repository.getProfitAndLoss({
      tenantId: context.tenantId,
      financeTenantId: context.financeTenantId,
      organizationId: context.organizationId,
      filters: context.filters,
      generatedAt: context.generatedAt,
    });

    const totalAssets = getAssets(balanceSheet);
    const totalLiabilities = getLiabilities(balanceSheet);
    const totalEquity = getEquity(balanceSheet);
    const totalIncome = getIncome(profitAndLoss);
    const totalExpense = getExpense(profitAndLoss);
    const netProfit = getNetProfit(profitAndLoss);

    const ratios = [
      RatioCalculator.calculate(
        "CURRENT_RATIO",
        "Current Ratio",
        "Liquidity",
        totalAssets,
        totalLiabilities,
      ),
      RatioCalculator.calculate(
        "DEBT_EQUITY_RATIO",
        "Debt Equity Ratio",
        "Leverage",
        totalLiabilities,
        Math.abs(totalEquity),
      ),
      RatioCalculator.calculate(
        "DEBT_ASSET_RATIO",
        "Debt Asset Ratio",
        "Leverage",
        totalLiabilities,
        totalAssets,
      ),
      RatioCalculator.calculate(
        "NET_PROFIT_MARGIN",
        "Net Profit Margin",
        "Profitability",
        netProfit,
        totalIncome,
      ),
      RatioCalculator.calculate(
        "EXPENSE_RATIO",
        "Expense Ratio",
        "Profitability",
        totalExpense,
        totalIncome,
      ),
      RatioCalculator.calculate(
        "RETURN_ON_ASSETS",
        "Return on Assets",
        "Profitability",
        netProfit,
        totalAssets,
      ),
      RatioCalculator.calculate(
        "RETURN_ON_EQUITY",
        "Return on Equity",
        "Profitability",
        netProfit,
        Math.abs(totalEquity),
      ),
    ];

    return {
      reportInfo: {
        code: "RATIO_ANALYSIS",
        title: "Ratio Analysis",
        organizationId: context.organizationId,
        financialYearId: context.filters.financialYearId ?? null,
        period: profitAndLoss.reportInfo.period,
        generatedAt: context.generatedAt,
        generatedBy: null,
        currency: "INR",
        isBalanced: null,
      },
      filters: context.filters,
      summary: {
        totalRatios: ratios.length,
        liquidityRatios: ratios.filter((ratio) => ratio.category === "Liquidity")
          .length,
        profitabilityRatios: ratios.filter(
          (ratio) => ratio.category === "Profitability",
        ).length,
        leverageRatios: ratios.filter((ratio) => ratio.category === "Leverage")
          .length,
      },
      data: StatementEngine.createResult({
        columns: [
          {
            key: "value",
            label: "Ratio",
            valueType: "RATIO",
          },
        ],
        rows: ratios.map((ratio) => ({
          key: ratio.code,
          label: ratio.name,
          groupKey: ratio.category,
          groupLabel: ratio.category,
          values: {
            value: ratio.value,
            displayValue: ratio.displayValue,
            numerator: ratio.numerator,
            denominator: ratio.denominator,
          },
          metadata: {
            ratio,
          },
        })),
        data: {
          ratios,
          balanceSheet,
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