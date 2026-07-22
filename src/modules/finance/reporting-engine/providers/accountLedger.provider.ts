import type { LedgerStyleReport, ReportingRepository } from "../repositories/reporting.repository";
import type { ReportProviderContext, ReportingProvider } from "./reporting.provider";

export class AccountLedgerProvider implements ReportingProvider<LedgerStyleReport> {
  definition = {
    code: "ACCOUNT_LEDGER",
    title: "Account Ledger",
    description: "Ledger movement for a selected account.",
    supportsExport: true,
    supportsPrint: true,
    filters: [
  {
    key: "accountId",
    label: "Account",
    type: "account",
    required: true,
  },
  {
    key: "partyId",
    label: "Party",
    type: "party",
    required: false,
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

  async generate(context: ReportProviderContext): Promise<LedgerStyleReport> {
    if (!context.filters.accountId) {
      throw new Error("accountId is required for Account Ledger.");
    }

    return this.repository.getAccountLedger(context);
  }
}