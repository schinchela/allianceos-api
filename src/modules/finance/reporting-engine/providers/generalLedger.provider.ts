import { ReportingEngineRules } from "../business-rules/reporting.engine.rules";
import type { LedgerStyleReport, ReportingRepository } from "../repositories/reporting.repository";
import type { ReportProviderContext, ReportingProvider } from "./reporting.provider";

export class GeneralLedgerProvider implements ReportingProvider<LedgerStyleReport> {
  definition = {
    code: "GENERAL_LEDGER",
    title: "General Ledger",
    description: "Complete ledger movement across all accounts.",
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

  async generate(context: ReportProviderContext): Promise<LedgerStyleReport> {
    const report = await this.repository.getGeneralLedger(context);
    ReportingEngineRules.ensureGeneralLedgerValid(report);
    return report;
  }
}