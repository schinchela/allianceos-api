import type { FinanceReportFilter } from "../types/reporting.types";

export interface AccountLedgerEntity {
  reportCode: "ACCOUNT_LEDGER";

  generatedAt: string;

  accountId: string;

  accountCode: string | null;

  accountName: string | null;

  filters: FinanceReportFilter;

  openingBalance: number;

  closingBalance: number;

  rows: GeneralLedgerRowEntity[];
}

import type { GeneralLedgerRowEntity } from "./generalLedger.entity";