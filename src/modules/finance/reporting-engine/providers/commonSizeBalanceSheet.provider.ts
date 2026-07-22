import type {
  BalanceSheetReport,
  BalanceSheetSection,
  FinanceReportFilter,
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

type CommonSizeBalanceSheetSummary = {
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  baseAmount: number;
};

type CommonSizeBalanceSheetReport = {
  reportInfo: {
    code: "COMMON_SIZE_BALANCE_SHEET";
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
  summary: CommonSizeBalanceSheetSummary;
  data: ReturnType<typeof StatementEngine.createResult>;
  capabilities: {
    pdf: boolean;
    excel: boolean;
    csv: boolean;
    print: boolean;
    drillDown: boolean;
  };
};

type BalanceSheetCommonSizeRow = {
  key: string;
  label: string;
  groupKey: "ASSETS" | "LIABILITIES" | "EQUITY";
  groupLabel: string;
  accountId: string;
  accountCode: string | null;
  accountName: string | null;
  accountType: string | null;
  amount: number;
  commonSizePercentage: number | null;
};

function flattenSection(params: {
  sectionKey: BalanceSheetCommonSizeRow["groupKey"];
  sectionLabel: string;
  section: BalanceSheetSection;
  baseAmount: number;
}): BalanceSheetCommonSizeRow[] {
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

function flattenBalanceSheet(
  report: BalanceSheetReport,
): BalanceSheetCommonSizeRow[] {
  const baseAmount = report.summary.totalAssets;

  return [
    ...flattenSection({
      sectionKey: "ASSETS",
      sectionLabel: "Assets",
      section: report.data.assets,
      baseAmount,
    }),
    ...flattenSection({
      sectionKey: "LIABILITIES",
      sectionLabel: "Liabilities",
      section: report.data.liabilities,
      baseAmount,
    }),
    ...flattenSection({
      sectionKey: "EQUITY",
      sectionLabel: "Equity",
      section: report.data.equity,
      baseAmount,
    }),
  ];
}

export class CommonSizeBalanceSheetProvider
  implements ReportingProvider<CommonSizeBalanceSheetReport>
{
  readonly definition: ReportProviderDefinition = {
    code: "COMMON_SIZE_BALANCE_SHEET",
    title: "Common Size Balance Sheet",
    description:
      "Shows each balance sheet line item as a percentage of total assets.",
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
        key: "toDate",
        label: "As At Date",
        type: "date",
        required: false,
      },
    ],
  };

  constructor(private readonly repository: ReportingRepository) {}

  async generate(
    context: ReportProviderContext,
  ): Promise<CommonSizeBalanceSheetReport> {
    const balanceSheet = await this.repository.getBalanceSheet({
      tenantId: context.tenantId,
      financeTenantId: context.financeTenantId,
      organizationId: context.organizationId,
      filters: context.filters,
      generatedAt: context.generatedAt,
    });

    const rows = flattenBalanceSheet(balanceSheet);

    return {
      reportInfo: {
        code: "COMMON_SIZE_BALANCE_SHEET",
        title: "Common Size Balance Sheet",
        organizationId: context.organizationId,
        financialYearId: context.filters.financialYearId ?? null,
        period: balanceSheet.reportInfo.period,
        generatedAt: context.generatedAt,
        generatedBy: null,
        currency: "INR",
        isBalanced: balanceSheet.summary.isBalanced,
      },
      filters: context.filters,
      summary: {
        totalAssets: balanceSheet.summary.totalAssets,
        totalLiabilities: balanceSheet.summary.totalLiabilities,
        totalEquity: balanceSheet.summary.totalEquity,
        baseAmount: balanceSheet.summary.totalAssets,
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
            label: "% of Total Assets",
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
          balanceSheet,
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