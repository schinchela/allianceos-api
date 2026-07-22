import type {
  FinanceReportFilter,
  Gstr3bReport,
  Gstr3bSectionRow,
} from "../entities/reporting.types";

import type {
  ReportingRepository,
} from "../repositories/reporting.repository";

import type {
  ReportProviderDefinition,
  ReportProviderContext,
  ReportingProvider,
} from "./reporting.provider";

function emptyRow(
  sectionCode: string,
  sectionName: string,
): Gstr3bSectionRow {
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

export class Gstr3bProvider
  implements ReportingProvider<Gstr3bReport>
{
  readonly definition: ReportProviderDefinition = {
    code: "GSTR3B",
    title: "GSTR-3B",
    description: "Monthly GST summary return.",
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
  ): Promise<Gstr3bReport> {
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
            reportCode: "GSTR3B",
            fromDate: filters.fromDate,
            toDate: filters.toDate,
          })
        : [];

    const outwardSupplies = this.applyRows(
      [
        emptyRow(
          "3.1(a)",
          "Outward taxable supplies other than zero-rated, nil-rated and exempted",
        ),
        emptyRow(
          "3.1(b)",
          "Outward taxable supplies zero-rated",
        ),
        emptyRow(
          "3.1(c)",
          "Other outward nil-rated, exempted and non-GST supplies",
        ),
        emptyRow(
          "3.1(d)",
          "Inward supplies liable to reverse charge",
        ),
      ],
      rows,
    );

    const inwardSuppliesReverseCharge = this.applyRows(
      [
        emptyRow(
          "3.1(d)",
          "Inward supplies liable to reverse charge",
        ),
      ],
      rows,
    );

    const eligibleItc = this.applyRows(
      [
        emptyRow("4(A)(1)", "Import of goods"),
        emptyRow("4(A)(2)", "Import of services"),
        emptyRow("4(A)(3)", "Inward supplies liable to reverse charge"),
        emptyRow("4(A)(4)", "Inward supplies from ISD"),
        emptyRow("4(A)(5)", "All other ITC"),
        emptyRow("4(B)(1)", "ITC reversed - Rule 42/43"),
        emptyRow("4(B)(2)", "ITC reversed - Others"),
      ],
      rows,
    );

    const exemptNilNonGst = this.applyRows(
      [
        emptyRow(
          "5",
          "Exempt, nil-rated and non-GST inward supplies",
        ),
      ],
      rows,
    );

    const interestAndLateFee = this.applyRows(
      [
        emptyRow(
          "5.1",
          "Interest and late fee",
        ),
      ],
      rows,
    );

    return {
      reportInfo: {
        code: "GSTR3B",
        title: "GSTR-3B",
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
        outwardSupplies,
        inwardSuppliesReverseCharge,
        eligibleItc,
        exemptNilNonGst,
        interestAndLateFee,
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
    targetRows: Gstr3bSectionRow[],
    rows: Awaited<
      ReturnType<ReportingRepository["getStatutoryReportRows"]>
    >,
  ): Gstr3bSectionRow[] {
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