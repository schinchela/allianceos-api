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
  ComparisonEngine,
  StatementEngine,
} from "../statement-engine";

type ComparativeProfitAndLossSummary = {
  baseIncome: number;
  comparisonIncome: number;
  incomeVariance: number;

  baseExpense: number;
  comparisonExpense: number;
  expenseVariance: number;

  baseNetProfit: number;
  comparisonNetProfit: number;
  netProfitVariance: number;
};

type ComparativeProfitAndLossReport = {
  reportInfo: {
    code: "COMPARATIVE_PROFIT_AND_LOSS";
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
  summary: ComparativeProfitAndLossSummary;
  data: ReturnType<typeof StatementEngine.createResult>;
  capabilities: {
    pdf: boolean;
    excel: boolean;
    csv: boolean;
    print: boolean;
    drillDown: boolean;
  };
};

type ProfitAndLossFlatRow = {
  key: string;
  label: string;
  sectionKey: "INCOME" | "EXPENSES";
  sectionLabel: string;
  accountId: string;
  accountCode: string | null;
  accountName: string | null;
  accountType: string | null;
  amount: number;
};

function flattenSection(
  sectionKey: ProfitAndLossFlatRow["sectionKey"],
  sectionLabel: string,
  section: ProfitAndLossSection,
): ProfitAndLossFlatRow[] {
  return section.rows.map((row) => ({
    key: `${sectionKey}:${row.accountId}`,
    label: row.accountName ?? row.accountId,
    sectionKey,
    sectionLabel,
    accountId: row.accountId,
    accountCode: row.accountCode,
    accountName: row.accountName,
    accountType: row.accountType,
    amount: Number(row.amount || 0),
  }));
}

function flattenProfitAndLoss(
  report: ProfitAndLossReport,
): ProfitAndLossFlatRow[] {
  return [
    ...flattenSection("INCOME", "Income", report.data.income),
    ...flattenSection("EXPENSES", "Expenses", report.data.expenses),
  ];
}
export class ComparativeProfitAndLossProvider
  implements ReportingProvider<ComparativeProfitAndLossReport>
{
  readonly definition: ReportProviderDefinition = {
    code: "COMPARATIVE_PROFIT_AND_LOSS",
    title: "Comparative Profit & Loss",
    description:
      "Compares income, expenses, and net profit between two reporting periods.",
    supportsExport: true,
    supportsPrint: true,
    filters: [
      {
        key: "financialYearId",
        label: "Base Financial Year",
        type: "financialYear",
        required: false,
      },
      {
        key: "fromDate",
        label: "Base From Date",
        type: "date",
        required: false,
      },
      {
        key: "toDate",
        label: "Base To Date",
        type: "date",
        required: false,
      },
    ],
  };

  constructor(private readonly repository: ReportingRepository) {}

  async generate(
    context: ReportProviderContext,
  ): Promise<ComparativeProfitAndLossReport> {
    const baseReport = await this.repository.getProfitAndLoss({
      tenantId: context.tenantId,
      financeTenantId: context.financeTenantId,
      organizationId: context.organizationId,
      filters: context.filters,
      generatedAt: context.generatedAt,
    });

    const comparisonFilters: FinanceReportFilter = {
      ...context.filters,
      fromDate: context.filters.fromDate ?? null,
      toDate: context.filters.toDate ?? null,
    };

    const comparisonReport = await this.repository.getProfitAndLoss({
      tenantId: context.tenantId,
      financeTenantId: context.financeTenantId,
      organizationId: context.organizationId,
      filters: comparisonFilters,
      generatedAt: context.generatedAt,
    });

    const baseRows = flattenProfitAndLoss(baseReport);
    const comparisonRows = flattenProfitAndLoss(comparisonReport);

    const rowsByKey = new Map<
      string,
      {
        base?: ProfitAndLossFlatRow;
        comparison?: ProfitAndLossFlatRow;
      }
    >();

    for (const row of baseRows) {
      rowsByKey.set(row.key, {
        ...(rowsByKey.get(row.key) ?? {}),
        base: row,
      });
    }

    for (const row of comparisonRows) {
      rowsByKey.set(row.key, {
        ...(rowsByKey.get(row.key) ?? {}),
        comparison: row,
      });
    }

    const statementRows = Array.from(rowsByKey.entries()).map(
      ([key, rowPair]) => {
        const referenceRow = rowPair.base ?? rowPair.comparison;

        return {
          key,
          label: referenceRow?.label ?? key,
          groupKey: referenceRow?.sectionKey ?? null,
          groupLabel: referenceRow?.sectionLabel ?? null,
          accountId: referenceRow?.accountId ?? null,
          accountCode: referenceRow?.accountCode ?? null,
          accountName: referenceRow?.accountName ?? null,
          accountType: referenceRow?.accountType ?? null,
          values: {
            base: rowPair.base?.amount ?? 0,
            comparison: rowPair.comparison?.amount ?? 0,
          },
        };
      },
    );

    const comparedRows = ComparisonEngine.compareRows({
      baseColumnKey: "base",
      comparisonColumnKey: "comparison",
      rows: statementRows,
    });

    const summary: ComparativeProfitAndLossSummary = {
      baseIncome: baseReport.summary.totalIncome,
      comparisonIncome: comparisonReport.summary.totalIncome,
      incomeVariance:
        comparisonReport.summary.totalIncome -
        baseReport.summary.totalIncome,

      baseExpense: baseReport.summary.totalExpense,
      comparisonExpense: comparisonReport.summary.totalExpense,
      expenseVariance:
        comparisonReport.summary.totalExpense -
        baseReport.summary.totalExpense,

      baseNetProfit: baseReport.summary.netProfit,
      comparisonNetProfit: comparisonReport.summary.netProfit,
      netProfitVariance:
        comparisonReport.summary.netProfit -
        baseReport.summary.netProfit,
    };

    return {
      reportInfo: {
        code: "COMPARATIVE_PROFIT_AND_LOSS",
        title: "Comparative Profit & Loss",
        organizationId: context.organizationId,
        financialYearId: context.filters.financialYearId ?? null,
        period: baseReport.reportInfo.period,
        generatedAt: context.generatedAt,
        generatedBy: null,
        currency: "INR",
        isBalanced: null,
      },
      filters: context.filters,
      summary,
      data: StatementEngine.createResult({
        columns: ComparisonEngine.comparisonColumns({
          baseLabel: "Base",
          comparisonLabel: "Comparison",
        }),
        rows: comparedRows,
        data: {
          base: baseReport,
          comparison: comparisonReport,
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