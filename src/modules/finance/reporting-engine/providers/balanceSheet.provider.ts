import type { BalanceSheetReport } from "../entities/reporting.types";
import type { ReportingRepository } from "../repositories/reporting.repository";
import type {
  ReportProviderContext,
  ReportingProvider,
} from "./reporting.provider";

export class BalanceSheetProvider implements ReportingProvider<BalanceSheetReport> {
  definition = {
    code: "BALANCE_SHEET",
    title: "Balance Sheet",
    description:
      "Statement of assets, liabilities, and equity as at the selected reporting date.",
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
        key: "toDate",
        label: "As At Date",
        type: "date",
        required: true,
      },
    ],
  } as const;

  constructor(private readonly repository: ReportingRepository) {}

  async generate(context: ReportProviderContext): Promise<BalanceSheetReport> {
    return this.repository.getBalanceSheet(context);
  }
}