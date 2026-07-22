import type { FundsFlowReport } from "../entities/reporting.types";
import type { ReportingRepository } from "../repositories/reporting.repository";
import type {
  ReportProviderContext,
  ReportingProvider,
} from "./reporting.provider";

export class FundsFlowProvider implements ReportingProvider<FundsFlowReport> {
  definition = {
    code: "FUNDS_FLOW",
    title: "Funds Flow",
    description:
      "Statement of sources and application of funds for the selected reporting period.",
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

  async generate(context: ReportProviderContext): Promise<FundsFlowReport> {
    return this.repository.getFundsFlow(context);
  }
}