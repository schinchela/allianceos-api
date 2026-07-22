import type { FinanceReportFilter } from "../types/reporting.types";

export interface GeneralLedgerRowEntity {
  ledgerEntryId: string;

  transactionDate: string;

  referenceNumber: string | null;

  narration: string | null;

  accountId: string;

  accountCode: string | null;

  accountName: string | null;

  debit: number;

  credit: number;

  runningBalance: number;
}

export interface GeneralLedgerEntity {
  reportCode: "GENERAL_LEDGER";

  generatedAt: string;

  filters: FinanceReportFilter;

  rows: GeneralLedgerRowEntity[];

  totalDebit: number;

  totalCredit: number;
}