import type {
  FinanceReportFilter,
  PurchaseRegisterReport,
  PurchaseRegisterRow,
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
): PurchaseRegisterRow {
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

export class PurchaseRegisterProvider
  implements ReportingProvider<PurchaseRegisterReport>
{
  readonly definition: ReportProviderDefinition = {
    code: "PURCHASE_REGISTER",
    title: "Purchase Register",
    description: "GST purchase register summary.",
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
  ): Promise<PurchaseRegisterReport> {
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
            reportCode: "PURCHASE_REGISTER",
            fromDate: filters.fromDate,
            toDate: filters.toDate,
          })
        : [];

    const purchases = this.applyRows(
      [emptyRow("PURCHASES", "Purchases")],
      rows,
    );

    const reverseChargePurchases = this.applyRows(
      [emptyRow("RCM_PURCHASES", "Reverse charge purchases")],
      rows,
    );

    const itcEligiblePurchases = this.applyRows(
      [emptyRow("ITC_ELIGIBLE", "ITC eligible purchases")],
      rows,
    );

    const itcBlockedPurchases = this.applyRows(
      [emptyRow("ITC_BLOCKED", "ITC blocked purchases")],
      rows,
    );

    return {
      reportInfo: {
        code: "PURCHASE_REGISTER",
        title: "Purchase Register",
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
        purchases,
        reverseChargePurchases,
        itcEligiblePurchases,
        itcBlockedPurchases,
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
    targetRows: PurchaseRegisterRow[],
    rows: Awaited<
      ReturnType<ReportingRepository["getStatutoryReportRows"]>
    >,
  ): PurchaseRegisterRow[] {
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