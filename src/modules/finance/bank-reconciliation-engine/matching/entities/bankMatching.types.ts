export type BankMatchingConfidenceLevel =
  | "HIGH"
  | "MEDIUM"
  | "LOW"
  | "NONE";

export interface BankVoucherFingerprint {
  sourceEngine: string;
  sourceType: string;
  sourceId: string;
  postingRequestId: string;
  ledgerEntryId: string;
  ledgerAccountId: string;
  transactionDate: string;
  referenceNumber: string | null;
  narration: string | null;
  debit: number;
  credit: number;
  amount: number;
  direction: "INFLOW" | "OUTFLOW";
  tokens: string[];
}

export interface BankMatchCandidate {
  statementLineId: string;
  postingRequestId: string;
  ledgerEntryId: string;
  sourceEngine: string;
  sourceType: string;
  sourceId: string;
  confidence: number;
  confidenceLevel: BankMatchingConfidenceLevel;
  reasons: string[];
  matchedFields: string[];
}

export interface BankMatchingResult {
  statementLineId: string;
  matched: boolean;
  bestCandidate: BankMatchCandidate | null;
  candidates: BankMatchCandidate[];
}

export interface BankMatcher {
  readonly code: string;
  readonly label: string;

  match(params: {
    statementLineId: string;
    statementDate: string;
    statementAmount: number;
    statementDirection: "INFLOW" | "OUTFLOW";
    statementReferenceNumber: string | null;
    statementChequeNumber: string | null;
    statementDescription: string;
    fingerprints: BankVoucherFingerprint[];
  }): Promise<BankMatchCandidate[]>;
}