export type DirectTaxPostingEntryType =
  | "DEBIT"
  | "CREDIT";

export interface DirectTaxPostingInstructionLine {
  entryType: DirectTaxPostingEntryType;

  ledgerCode: string;

  ledgerName: string;

  amount: number;

  narration?: string;

  metadata?: Record<string, unknown>;
}

export interface DirectTaxPostingInstruction {
  applicable: boolean;

  voucherType: string;

  sourceDocumentId: string;

  withholdingCode: string;

  sectionReference: string;

  paymentNatureCode: string;

  currencyCode: string;

  lines: DirectTaxPostingInstructionLine[];

  metadata?: Record<string, unknown>;
}