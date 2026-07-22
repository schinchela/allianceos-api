import type {
  FinanceReportFilter,
  VendorGstSummaryReport,
  VendorGstSummaryRow,
} from "../entities/reporting.types";

import type { ReportingRepository } from "../repositories/reporting.repository";

import type {
  ReportProviderContext,
  ReportProviderDefinition,
  ReportingProvider,
} from "./reporting.provider";

export class VendorGstSummaryProvider
  implements ReportingProvider<VendorGstSummaryReport>
{
  readonly definition: ReportProviderDefinition = {
    code: "VENDOR_GST_SUMMARY",
    title: "Vendor GST Summary",
    description: "Vendor-wise GST purchase summary.",
    supportsExport: true,
    supportsPrint: true,
    filters: [
      { key: "organizationId", label: "Organization", type: "text", required: true },
      { key: "financialYearId", label: "Financial Year", type: "financialYear", required: false },
      { key: "fromDate", label: "From Date", type: "date", required: true },
      { key: "toDate", label: "To Date", type: "date", required: true },
    ],
  };

  constructor(private readonly repository: ReportingRepository) {}

  async generate(
    context: ReportProviderContext,
  ): Promise<VendorGstSummaryReport> {
    const filters: FinanceReportFilter = context.filters;

    const period =
      filters.fromDate && filters.toDate
        ? `${filters.fromDate} to ${filters.toDate}`
        : filters.financialYearId ?? "Current period";

    const rows =
      filters.fromDate && filters.toDate
        ? await this.repository.getPartyGstSummaryRows({
            financeTenantId: context.financeTenantId,
            organizationId: context.organizationId,
            reportCode: "PURCHASE_REGISTER",
            partyRole: "VENDOR",
            fromDate: filters.fromDate,
            toDate: filters.toDate,
          })
        : [];

    const vendors: VendorGstSummaryRow[] = rows.map((row) => ({
      vendorId: row.party_id ?? "UNKNOWN_VENDOR",
      vendorName: row.party_id ?? "Unknown Vendor",
      invoiceCount: Number(row.invoice_count ?? 0),
      taxableValue: Number(row.taxable_value ?? 0),
      igstAmount: Number(row.igst_amount ?? 0),
      cgstAmount: Number(row.cgst_amount ?? 0),
      sgstAmount: Number(row.sgst_amount ?? 0),
      utgstAmount: Number(row.utgst_amount ?? 0),
      cessAmount: Number(row.cess_amount ?? 0),
      totalTaxAmount: Number(row.total_tax_amount ?? 0),
    }));

    return {
      reportInfo: {
        code: "VENDOR_GST_SUMMARY",
        title: "Vendor GST Summary",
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
        vendors,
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
}