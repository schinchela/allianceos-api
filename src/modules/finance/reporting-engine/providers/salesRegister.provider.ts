import type {
  FinanceReportFilter,
  SalesRegisterReport,
  SalesRegisterRow,
} from "../entities/reporting.types";

import type { ReportingRepository } from "../repositories/reporting.repository";

import type {
  ReportProviderContext,
  ReportProviderDefinition,
  ReportingProvider,
} from "./reporting.provider";

function emptyRow(
  sectionCode: string,
  sectionName: string,
): SalesRegisterRow {
  return {
    sectionCode,
    sectionName,
    taxableValue: 0,
    igstAmount: 0,
    cgstAmount: 0,
    sgstAmount: 0,
    utgstAmount: 0,
    cessAmount: 0,
    totalTaxAmount: 0,
  };
}

export class SalesRegisterProvider
  implements ReportingProvider<SalesRegisterReport>
{
  readonly definition: ReportProviderDefinition = {
    code: "SALES_REGISTER",
    title: "Sales Register",
    description: "Sales Register",
    supportsExport: true,
    supportsPrint: true,
    filters: [
      {
        key: "organizationId",
        label: "Organization",
        type: "text",
        required: true,
      },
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
        required: true,
      },
      {
        key: "toDate",
        label: "To Date",
        type: "date",
        required: true,
      },
    ],
  };

  constructor(
    private readonly repository: ReportingRepository,
  ) {}

  async generate(
    context: ReportProviderContext,
  ): Promise<SalesRegisterReport> {
    const filters: FinanceReportFilter = context.filters;

    const period =
      filters.fromDate && filters.toDate
        ? `${filters.fromDate} to ${filters.toDate}`
        : filters.financialYearId ?? "Current Period";

    const rows =
      filters.fromDate && filters.toDate
        ? await this.repository.getStatutoryReportRows({
            financeTenantId: context.financeTenantId,
            organizationId: context.organizationId,
            reportCode: "SALES_REGISTER",
            fromDate: filters.fromDate,
            toDate: filters.toDate,
          })
        : [];

    return {
      reportInfo: {
        code: "SALES_REGISTER",
        title: "Sales Register",
        organizationId: context.organizationId,
        financialYearId: filters.financialYearId ?? null,
        period,
        generatedAt: context.generatedAt,
        generatedBy: null,
        currency: "INR",
        isBalanced: null,
      },

      filters,

      summary: {
        status: "DRAFT",
        returnPeriod: period,
      },

      data: {
        sales: this.applyRows(
          [
            emptyRow(
              "SALES",
              "Sales",
            ),
          ],
          rows,
        ),
      },

      capabilities: {
        pdf: true,
        excel: true,
        csv: true,
        print: true,
        drillDown: true,
      },
    };
  }

  private applyRows(
    targetRows: SalesRegisterRow[],
    rows: Awaited<
      ReturnType<ReportingRepository["getStatutoryReportRows"]>
    >,
  ): SalesRegisterRow[] {
    return targetRows.map((target) => {
      const matched = rows.find(
        (row) =>
          row.schedule_code === target.sectionCode ||
          row.bucket_code === target.sectionCode ||
          row.line_code === target.sectionCode,
      );

      if (!matched) {
        return target;
      }

      return {
        ...target,
        taxableValue: Number(matched.taxable_value ?? 0),
        igstAmount: Number(matched.igst_amount ?? 0),
        cgstAmount: Number(matched.cgst_amount ?? 0),
        sgstAmount: Number(matched.sgst_amount ?? 0),
        utgstAmount: Number(matched.utgst_amount ?? 0),
        cessAmount: Number(matched.cess_amount ?? 0),
        totalTaxAmount: Number(matched.total_tax_amount ?? 0),
      };
    });
  }
}