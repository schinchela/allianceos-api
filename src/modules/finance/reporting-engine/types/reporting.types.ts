export type FinanceReportCode =
  | "TRIAL_BALANCE"
  | "GENERAL_LEDGER"
  | "ACCOUNT_LEDGER"
  | "DAY_BOOK"
  | "CASH_BOOK"
  | "BANK_BOOK";

export interface FinanceReportFilter {
  organizationId: string;
  financialYearId?: string | null;
  fromDate?: string | null;
  toDate?: string | null;
  accountId?: string | null;
  partyId?: string | null;
}

export interface TrialBalanceRow {
  accountId: string;
  accountCode: string | null;
  accountName: string | null;
  accountType: string | null;
  totalDebit: number;
  totalCredit: number;
  closingBalance: number;
  debitBalance: number;
  creditBalance: number;
}

export interface TrialBalanceReport {
  reportCode: "TRIAL_BALANCE";
  generatedAt: string;
  filters: FinanceReportFilter;
  rows: TrialBalanceRow[];
  totalDebit: number;
  totalCredit: number;
  difference: number;
}

export interface DayBookRow {
  postingRequestId: string;
  transactionDate: string;
  referenceNumber: string | null;
  narration: string | null;
  accountId: string;
  accountCode: string | null;
  accountName: string | null;
  debit: number;
  credit: number;
}

export interface DayBookReport {
  reportCode: "DAY_BOOK";
  generatedAt: string;
  filters: FinanceReportFilter;
  rows: DayBookRow[];
  totalDebit: number;
  totalCredit: number;
  difference: number;
}