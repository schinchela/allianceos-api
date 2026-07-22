import type {
  CustomerGstSummaryReport,
  CustomerGstSummaryRow,
  FinanceReportFilter,
} from "../entities/reporting.types";

import type { ReportingRepository } from "../repositories/reporting.repository";

import type {
  ReportProviderContext,
  ReportProviderDefinition,
  ReportingProvider,
} from "./reporting.provider";

export class CustomerGstSummaryProvider
  implements ReportingProvider<CustomerGstSummaryReport>
{
  readonly definition: ReportProviderDefinition = {
    code: "CUSTOMER_GST_SUMMARY",
    title: "Customer GST Summary",
    description: "Customer-wise GST sales summary.",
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
    key: "fromDate",
    label: "From Date",
    type: "date",
    required: false,
  },
  {
    key: "toDate",
    label: "To Date",
    type: "date",
    required: false,
  },
  {
    key: "accountId",
    label: "Cash Account",
    type: "account",
    required: false,
  },
  {
    key: "partyId",
    label: "Party",
    type: "party",
    required: false,
  },
],
  };

  constructor(
    private readonly repository: ReportingRepository,
  ) {}

  async generate(
    context: ReportProviderContext,
  ): Promise<CustomerGstSummaryReport> {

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
            reportCode: "SALES_REGISTER",
            partyRole: "CUSTOMER",
            fromDate: filters.fromDate,
            toDate: filters.toDate,
          })
        : [];

    const customers: CustomerGstSummaryRow[] =
      rows.map((row) => ({
        customerId: row.party_id ?? "UNKNOWN_CUSTOMER",
        customerName: row.party_id ?? "Unknown Customer",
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
        code: "CUSTOMER_GST_SUMMARY",
        title: "Customer GST Summary",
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
        customers,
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