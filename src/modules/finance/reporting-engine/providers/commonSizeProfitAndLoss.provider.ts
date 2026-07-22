import type {
  FinanceReportFilter,
  ProfitAndLossReport,
  ProfitAndLossSection,
} from "../entities/reporting.types";
import type { ReportingRepository } from "../repositories/reporting.repository";
import type {
  ReportProviderContext,
  ReportProviderDefinition,
  ReportingProvider,
} from "./reporting.provider";

import {
  CommonSizeCalculator,
  StatementEngine,
} from "../statement-engine";

type CommonSizeProfitAndLossSummary = {
  totalIncome: number;
  totalExpense: number;
  netProfit: number;
  baseAmount: number;
};

type CommonSizeProfitAndLossReport = {
  reportInfo: {
    code: "COMMON_SIZE_PROFIT_AND_LOSS";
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
  summary: CommonSizeProfitAndLossSummary;
  data: ReturnType<typeof StatementEngine.createResult>;
  capabilities: {
    pdf: boolean;
    excel: boolean;
    csv: boolean;
    print: boolean;
    drillDown: boolean;
  };
};

type CommonSizeProfitAndLossRow = {
  key: string;
  label: string;
  groupKey: "INCOME" | "EXPENSES";
  groupLabel: string;
  accountId: string;
  accountCode: string | null;
  accountName: string | null;
  accountType: string | null;
  amount: number;
  commonSizePercentage: number | null;
};

function flattenSection(params: {
  sectionKey: CommonSizeProfitAndLossRow["groupKey"];
  sectionLabel: string;
  section: ProfitAndLossSection;
  baseAmount: number;
}): CommonSizeProfitAndLossRow[] {
  return params.section.rows.map((row) => {
    const amount = Number(row.amount || 0);

    return {
      key: `${params.sectionKey}:${row.accountId}`,
      label: row.accountName ?? row.accountId,
      groupKey: params.sectionKey,
      groupLabel: params.sectionLabel,
      accountId: row.accountId,
      accountCode: row.accountCode,
      accountName: row.accountName,
      accountType: row.accountType,
      amount,
      commonSizePercentage: CommonSizeCalculator.calculate(
        amount,
        params.baseAmount,
      ).percentage,
    };
  });
}

function flattenProfitAndLoss(
  report: ProfitAndLossReport,
): CommonSizeProfitAndLossRow[] {
  const baseAmount = report.summary.totalIncome;

  return [
    ...flattenSection({
      sectionKey: "INCOME",
      sectionLabel: "Income",
      section: report.data.income,
      baseAmount,
    }),
    ...flattenSection({
      sectionKey: "EXPENSES",
      sectionLabel: "Expenses",
      section: report.data.expenses,
      baseAmount,
    }),
  ];
}

export class CommonSizeProfitAndLossProvider
  implements ReportingProvider<CommonSizeProfitAndLossReport>
{
  readonly definition: ReportProviderDefinition = {
    code: "COMMON_SIZE_PROFIT_AND_LOSS",
    title: "Common Size Profit & Loss",
    description:
      "Shows each profit and loss line item as a percentage of total income.",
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

  async generate(
    context: ReportProviderContext,
  ): Promise<CommonSizeProfitAndLossReport> {
    const profitAndLoss = await this.repository.getProfitAndLoss({
      tenantId: context.tenantId,
      financeTenantId: context.financeTenantId,
      organizationId: context.organizationId,
      filters: context.filters,
      generatedAt: context.generatedAt,
    });

    const rows = flattenProfitAndLoss(profitAndLoss);

    return {
      reportInfo: {
        code: "COMMON_SIZE_PROFIT_AND_LOSS",
        title: "Common Size Profit & Loss",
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
        totalIncome: profitAndLoss.summary.totalIncome,
        totalExpense: profitAndLoss.summary.totalExpense,
        netProfit: profitAndLoss.summary.netProfit,
        baseAmount: profitAndLoss.summary.totalIncome,
      },
      data: StatementEngine.createResult({
        columns: [
          {
            key: "amount",
            label: "Amount",
            valueType: "AMOUNT",
          },
          {
            key: "commonSizePercentage",
            label: "% of Total Income",
            valueType: "PERCENTAGE",
          },
        ],
        rows: rows.map((row) => ({
          key: row.key,
          label: row.label,
          groupKey: row.groupKey,
          groupLabel: row.groupLabel,
          accountId: row.accountId,
          accountCode: row.accountCode,
          accountName: row.accountName,
          accountType: row.accountType,
          values: {
            amount: row.amount,
            commonSizePercentage: row.commonSizePercentage,
          },
        })),
        data: {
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