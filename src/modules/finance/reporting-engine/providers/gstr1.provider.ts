import type {
  FinanceReportFilter,
  Gstr1Report,
  Gstr1SectionRow,
} from "../entities/reporting.types";

import type {
  ReportingRepository,
} from "../repositories/reporting.repository";

import type {
  ReportProviderContext,
  ReportProviderDefinition,
  ReportingProvider,
} from "./reporting.provider";

function emptyRow(
  sectionCode: string,
  sectionName: string,
): Gstr1SectionRow {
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

export class Gstr1Provider
  implements ReportingProvider<Gstr1Report>
{
  readonly definition: ReportProviderDefinition = {
    code: "GSTR1",
    title: "GSTR-1",
    description: "GST outward supplies return.",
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
  ): Promise<Gstr1Report> {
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
            reportCode: "GSTR1",
            fromDate: filters.fromDate,
            toDate: filters.toDate,
          })
        : [];

    return {
      reportInfo: {
        code: "GSTR1",
        title: "GSTR-1",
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
        b2bInvoices: this.applyRows(
          [emptyRow("B2B", "B2B invoices")],
          rows,
        ),
        exportInvoices: this.applyRows(
          [emptyRow("6A", "Export invoices")],
          rows,
        ),
        creditDebitNotes: this.applyRows(
          [emptyRow("CDNR", "Credit/Debit notes - registered")],
          rows,
        ),
        hsnSummary: this.applyRows(
          [emptyRow("HSN", "HSN/SAC summary")],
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
    targetRows: Gstr1SectionRow[],
    rows: Awaited<
      ReturnType<ReportingRepository["getStatutoryReportRows"]>
    >,
  ): Gstr1SectionRow[] {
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
        taxableValue: Number(matched.taxable_value || 0),
        igstAmount: Number(matched.igst_amount || 0),
        cgstAmount: Number(matched.cgst_amount || 0),
        sgstAmount: Number(matched.sgst_amount || 0),
        utgstAmount: Number(matched.utgst_amount || 0),
        cessAmount: Number(matched.cess_amount || 0),
        totalTaxAmount: Number(matched.total_tax_amount || 0),
      };
    });
  }
}