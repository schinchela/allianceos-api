import type { IncomeAndExpenditureReport } from "../entities/reporting.types";
import type { ReportingRepository } from "../repositories/reporting.repository";
import type {
  ReportProviderContext,
  ReportingProvider,
} from "./reporting.provider";

export class IncomeAndExpenditureProvider
  implements ReportingProvider<IncomeAndExpenditureReport>
{
  definition = {
    code: "INCOME_AND_EXPENDITURE",
    title: "Income & Expenditure",
    description:
      "Statement of income, expenditure, and surplus or deficit for the selected reporting period.",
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
  ): Promise<IncomeAndExpenditureReport> {
    return this.repository.getIncomeAndExpenditure(context);
  }
}