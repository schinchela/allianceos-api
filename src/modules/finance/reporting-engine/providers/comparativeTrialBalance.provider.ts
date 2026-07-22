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
  ComparisonEngine,
  StatementEngine,
} from "../statement-engine";

type ComparativeTrialBalanceReport = {
  reportInfo: {
    code: "COMPARATIVE_TRIAL_BALANCE";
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
    baseTotal: number;
    comparisonTotal: number;
    variance: number;
    variancePercentage: number | null;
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

export class ComparativeTrialBalanceProvider
  implements ReportingProvider<ComparativeTrialBalanceReport>
{
  readonly definition: ReportProviderDefinition = {
    code: "COMPARATIVE_TRIAL_BALANCE",
    title: "Comparative Trial Balance",
    description:
      "Compares trial balance account balances between two reporting periods.",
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
  ): Promise<ComparativeTrialBalanceReport> {
    const baseReport = await this.repository.getTrialBalance({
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

    const comparisonReport = await this.repository.getTrialBalance({
      tenantId: context.tenantId,
      financeTenantId: context.financeTenantId,
      organizationId: context.organizationId,
      filters: comparisonFilters,
      generatedAt: context.generatedAt,
    });

    const rowsByAccount = new Map<
      string,
      {
        base?: TrialBalanceReport["data"]["rows"][number];
        comparison?: TrialBalanceReport["data"]["rows"][number];
      }
    >();

    for (const row of baseReport.data.rows) {
      rowsByAccount.set(row.accountId, {
        ...(rowsByAccount.get(row.accountId) ?? {}),
        base: row,
      });
    }

    for (const row of comparisonReport.data.rows) {
      rowsByAccount.set(row.accountId, {
        ...(rowsByAccount.get(row.accountId) ?? {}),
        comparison: row,
      });
    }

    const statementRows = Array.from(rowsByAccount.entries()).map(
      ([accountId, rowPair]) => {
        const referenceRow = rowPair.base ?? rowPair.comparison;

        return {
          key: accountId,
          label: referenceRow?.accountName ?? accountId,
          accountId,
          accountCode: referenceRow?.accountCode ?? null,
          accountName: referenceRow?.accountName ?? null,
          accountType: referenceRow?.accountType ?? null,
          values: {
            base: rowPair.base?.closingBalance ?? 0,
            comparison: rowPair.comparison?.closingBalance ?? 0,
          },
        };
      },
    );

    const comparedRows = ComparisonEngine.compareRows({
      baseColumnKey: "base",
      comparisonColumnKey: "comparison",
      rows: statementRows,
    });

    const baseTotal = baseReport.summary.totalDebit;
    const comparisonTotal = comparisonReport.summary.totalDebit;
    const variance = comparisonTotal - baseTotal;
    const variancePercentage =
      baseTotal === 0 ? null : (variance / Math.abs(baseTotal)) * 100;

    return {
      reportInfo: {
        code: "COMPARATIVE_TRIAL_BALANCE",
        title: "Comparative Trial Balance",
        organizationId: context.organizationId,
        financialYearId: context.filters.financialYearId ?? null,
        period: baseReport.reportInfo.period,
        generatedAt: context.generatedAt,
        generatedBy: null,
        currency: "INR",
        isBalanced: null,
      },
      filters: context.filters,
      summary: {
        baseTotal,
        comparisonTotal,
        variance,
        variancePercentage,
      },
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