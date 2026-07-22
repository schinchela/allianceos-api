import type { FinanceReportFilter } from "../types/reporting.types";

export interface TrialBalanceRowEntity {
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

export interface TrialBalanceEntity {
  reportCode: "TRIAL_BALANCE";

  generatedAt: string;

  filters: FinanceReportFilter;

  rows: TrialBalanceRowEntity[];

  totalDebit: number;
  totalCredit: number;

  difference: number;
}