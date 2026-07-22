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
  ComparisonEngine,
  StatementEngine,
} from "../statement-engine";

type ComparativeBalanceSheetSummary = {
  baseAssets: number;
  comparisonAssets: number;
  assetsVariance: number;
  baseLiabilities: number;
  comparisonLiabilities: number;
  liabilitiesVariance: number;
  baseEquity: number;
  comparisonEquity: number;
  equityVariance: number;
};

type ComparativeBalanceSheetReport = {
  reportInfo: {
    code: "COMPARATIVE_BALANCE_SHEET";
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
  summary: ComparativeBalanceSheetSummary;
  data: ReturnType<typeof StatementEngine.createResult>;
  capabilities: {
    pdf: boolean;
    excel: boolean;
    csv: boolean;
    print: boolean;
    drillDown: boolean;
  };
};

type BalanceSheetFlatRow = {
  key: string;
  label: string;
  sectionKey: "ASSETS" | "LIABILITIES" | "EQUITY";
  sectionLabel: string;
  accountId: string;
  accountCode: string | null;
  accountName: string | null;
  accountType: string | null;
  amount: number;
};

function flattenSection(
  sectionKey: BalanceSheetFlatRow["sectionKey"],
  sectionLabel: string,
  section: BalanceSheetSection,
): BalanceSheetFlatRow[] {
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

function flattenBalanceSheet(
  report: BalanceSheetReport,
): BalanceSheetFlatRow[] {
  return [
    ...flattenSection("ASSETS", "Assets", report.data.assets),
    ...flattenSection("LIABILITIES", "Liabilities", report.data.liabilities),
    ...flattenSection("EQUITY", "Equity", report.data.equity),
  ];
}
export class ComparativeBalanceSheetProvider
  implements ReportingProvider<ComparativeBalanceSheetReport>
{
  readonly definition: ReportProviderDefinition = {
    code: "COMPARATIVE_BALANCE_SHEET",
    title: "Comparative Balance Sheet",
    description:
      "Compares assets, liabilities, and equity between two balance sheet periods.",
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
        key: "toDate",
        label: "Base As At Date",
        type: "date",
        required: false,
      },
    ],
  };

  constructor(private readonly repository: ReportingRepository) {}

  async generate(
    context: ReportProviderContext,
  ): Promise<ComparativeBalanceSheetReport> {
    const baseReport = await this.repository.getBalanceSheet({
      tenantId: context.tenantId,
      financeTenantId: context.financeTenantId,
      organizationId: context.organizationId,
      filters: context.filters,
      generatedAt: context.generatedAt,
    });

    const comparisonFilters: FinanceReportFilter = {
      ...context.filters,
      toDate: context.filters.toDate ?? null,
    };

    const comparisonReport = await this.repository.getBalanceSheet({
      tenantId: context.tenantId,
      financeTenantId: context.financeTenantId,
      organizationId: context.organizationId,
      filters: comparisonFilters,
      generatedAt: context.generatedAt,
    });

    const baseRows = flattenBalanceSheet(baseReport);
    const comparisonRows = flattenBalanceSheet(comparisonReport);

    const rowsByKey = new Map<
      string,
      {
        base?: BalanceSheetFlatRow;
        comparison?: BalanceSheetFlatRow;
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

    const summary: ComparativeBalanceSheetSummary = {
      baseAssets: baseReport.summary.totalAssets,
      comparisonAssets: comparisonReport.summary.totalAssets,
      assetsVariance:
        comparisonReport.summary.totalAssets -
        baseReport.summary.totalAssets,

      baseLiabilities: baseReport.summary.totalLiabilities,
      comparisonLiabilities:
        comparisonReport.summary.totalLiabilities,
      liabilitiesVariance:
        comparisonReport.summary.totalLiabilities -
        baseReport.summary.totalLiabilities,

      baseEquity: baseReport.summary.totalEquity,
      comparisonEquity: comparisonReport.summary.totalEquity,
      equityVariance:
        comparisonReport.summary.totalEquity -
        baseReport.summary.totalEquity,
    };

    return {
      reportInfo: {
        code: "COMPARATIVE_BALANCE_SHEET",
        title: "Comparative Balance Sheet",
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