import { ReportingEngineRules } from "../business-rules/reporting.engine.rules";
import type { DayBookReport } from "../entities/reporting.types";
import type { ReportingRepository } from "../repositories/reporting.repository";
import type {
  ReportProviderContext,
  ReportingProvider,
} from "./reporting.provider";

export class DayBookProvider implements ReportingProvider<DayBookReport> {
  definition = {
    code: "DAY_BOOK",
    title: "Day Book",
    description: "Chronological view of ledger entries for the selected period.",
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
    label: "Account",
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
  } as const;

  constructor(private readonly repository: ReportingRepository) {}

 async generate(context: ReportProviderContext): Promise<DayBookReport> {
  const report = await this.repository.getDayBook(context);

  if (!context.filters.accountId && !context.filters.partyId) {
    ReportingEngineRules.ensureDayBookBalanced(report);
  }

  return report;
}
}