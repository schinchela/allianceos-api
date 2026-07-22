import type {
  FinanceReportFilter,
  ItcRegisterReport,
  ItcRegisterRow,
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
): ItcRegisterRow {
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

export class ItcRegisterProvider
  implements ReportingProvider<ItcRegisterReport>
{
  readonly definition: ReportProviderDefinition = {
    code: "ITC_REGISTER",
    title: "ITC Register",
    description: "Input Tax Credit Register.",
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
  ): Promise<ItcRegisterReport> {
    const filters: FinanceReportFilter = context.filters;

    const period =
      filters.fromDate && filters.toDate
        ? `${filters.fromDate} to ${filters.toDate}`
        : filters.financialYearId ?? "Current period";

    const rows =
      filters.fromDate && filters.toDate
        ? await this.repository.getStatutoryReportRows({
            financeTenantId: context.financeTenantId,
            organizationId: context.organizationId,
            reportCode: "ITC_REGISTER",
            fromDate: filters.fromDate,
            toDate: filters.toDate,
          })
        : [];

    return {
      reportInfo: {
        code: "ITC_REGISTER",
        title: "ITC Register",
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
        eligibleItc: this.applyRows(
          [
            emptyRow(
              "ITC_ELIGIBLE",
              "Eligible Input Tax Credit",
            ),
          ],
          rows,
        ),

        reversedItc: this.applyRows(
          [
            emptyRow(
              "ITC_REVERSED",
              "Reversed Input Tax Credit",
            ),
          ],
          rows,
        ),

        blockedItc: this.applyRows(
          [
            emptyRow(
              "ITC_BLOCKED",
              "Blocked Input Tax Credit",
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
    targetRows: ItcRegisterRow[],
    rows: Awaited<
      ReturnType<ReportingRepository["getStatutoryReportRows"]>
    >,
  ): ItcRegisterRow[] {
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