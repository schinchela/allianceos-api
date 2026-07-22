import type { LedgerStyleReport, ReportingRepository } from "../repositories/reporting.repository";
import type { ReportProviderContext, ReportingProvider } from "./reporting.provider";

export class CashBookProvider implements ReportingProvider<LedgerStyleReport> {
  definition = {
    code: "CASH_BOOK",
    title: "Cash Book",
    description: "Cash account ledger movement for the selected period.",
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
    return this.repository.getCashBook(context);
  }
}