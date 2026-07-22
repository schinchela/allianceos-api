import type { ProfitAndLossReport } from "../entities/reporting.types";
import type { ReportingRepository } from "../repositories/reporting.repository";
import type {
  ReportProviderContext,
  ReportingProvider,
} from "./reporting.provider";

export class ProfitAndLossProvider
  implements ReportingProvider<ProfitAndLossReport>
{
  definition = {
    code: "PROFIT_AND_LOSS",
    title: "Profit & Loss",
    description:
      "Statement of income, expenses, and net profit or loss for the selected reporting period.",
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

  async generate(context: ReportProviderContext): Promise<ProfitAndLossReport> {
    return this.repository.getProfitAndLoss(context);
  }
}