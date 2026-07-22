import type { LedgerStyleReport, ReportingRepository } from "../repositories/reporting.repository";
import type { ReportProviderContext, ReportingProvider } from "./reporting.provider";

export class BankBookProvider implements ReportingProvider<LedgerStyleReport> {
  definition = {
    code: "BANK_BOOK",
    title: "Bank Book",
    description: "Bank account ledger movement for the selected period.",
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
  } as const;

  constructor(private readonly repository: ReportingRepository) {}

  async generate(context: ReportProviderContext): Promise<LedgerStyleReport> {
    return this.repository.getBankBook(context);
  }
}