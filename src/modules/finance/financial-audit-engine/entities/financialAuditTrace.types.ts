export interface FinancialAuditTraceAccount {
  code: string;
  name: string;
  type: string;
}

export interface FinancialAuditTraceParty {
  code: string;
  name: string;
  legalName: string | null;
}

export interface FinancialAuditTraceLedgerLine {
  sequence: number;
  account: FinancialAuditTraceAccount;
  party: FinancialAuditTraceParty | null;
  narration: string | null;
  debit: number;
  credit: number;
  transactionDate: string;
  accountingPeriodId: string | null;
  isReversal: boolean;
  reversedEntryReference: string | null;
}

export interface FinancialAuditReadableTrace {
  source: {
    engine: string;
    type: string;
    reference: string;
    documentId: string;
  };
  posting: {
    status: string;
    postingDate: string;
    financialYearId: string;
    accountingPeriodId: string | null;
    narration: string | null;
    totalDebit: number;
    totalCredit: number;
    balanced: boolean;
    postedAt: string | null;
    reversedAt: string | null;
    reversalReason: string | null;
    version: number;
  };
  lifecycle: {
    action: string;
    status: string;
    reasonCode: string | null;
    reasonName: string | null;
    remarks: string | null;
    performedAt: string;
    performedBy: string | null;
  }[];
  ledgerLines: FinancialAuditTraceLedgerLine[];
  exceptions: {
    severity: string;
    status: string;
    title: string;
    description: string;
    requestedCorrection: string | null;
    managementResponse: string | null;
  }[];
}
