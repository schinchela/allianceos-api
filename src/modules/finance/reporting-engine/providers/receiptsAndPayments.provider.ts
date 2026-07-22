import type { ReceiptsAndPaymentsReport } from "../entities/reporting.types";
import type { ReportingRepository } from "../repositories/reporting.repository";
import type {
  ReportProviderContext,
  ReportingProvider,
} from "./reporting.provider";

export class ReceiptsAndPaymentsProvider
  implements ReportingProvider<ReceiptsAndPaymentsReport>
{
  definition = {
    code: "RECEIPTS_AND_PAYMENTS",
    title: "Receipts & Payments",
    description:
      "Statement of cash and bank receipts and payments for the selected reporting period.",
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
    ],
  } as const;

  constructor(private readonly repository: ReportingRepository) {}

  async generate(
    context: ReportProviderContext,
  ): Promise<ReceiptsAndPaymentsReport> {
    return this.repository.getReceiptsAndPayments(context);
  }
}