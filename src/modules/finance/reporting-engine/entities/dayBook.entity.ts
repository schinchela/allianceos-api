import type { FinanceReportFilter } from "../types/reporting.types";

export interface DayBookRowEntity {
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

export interface DayBookEntity {
  reportCode: "DAY_BOOK";

  generatedAt: string;

  filters: FinanceReportFilter;

  rows: DayBookRowEntity[];

  totalDebit: number;

  totalCredit: number;

  difference: number;
}