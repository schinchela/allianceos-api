import type {
  DirectTaxPostingInstruction,
  DirectTaxPostingResult,
} from "../entities";

export interface GenerateDirectTaxPostingInstructionInput {
  applicable: boolean;

  voucherType: string;

  sourceDocumentId: string;

  grossAmount: number;

  taxAmount: number;

  expenseLedgerCode: string;

  expenseLedgerName: string;

  partyLedgerCode: string;

  partyLedgerName: string;

  tdsPayableLedgerCode: string;

  tdsPayableLedgerName: string;

  withholdingCode: string;

  sectionReference: string;

  paymentNatureCode: string;

  currencyCode: string;

  metadata?: Record<string, unknown>;
}

export class DirectTaxPostingEngine {
  generate(
    input: GenerateDirectTaxPostingInstructionInput,
  ): DirectTaxPostingResult {
    if (!input.applicable || input.taxAmount <= 0) {
      return {
        generated: false,
        applicable: false,
        instruction: null,
        reason:
          "Direct Tax posting instruction not generated because withholding is not applicable.",
        metadata: input.metadata,
      };
    }

    const netPartyAmount =
      Math.max(0, input.grossAmount - input.taxAmount);

    const instruction: DirectTaxPostingInstruction = {
      applicable: true,
      voucherType: input.voucherType,
      sourceDocumentId: input.sourceDocumentId,
      withholdingCode: input.withholdingCode,
      sectionReference: input.sectionReference,
      paymentNatureCode: input.paymentNatureCode,
      currencyCode: input.currencyCode,
      lines: [
        {
          entryType: "DEBIT",
          ledgerCode: input.expenseLedgerCode,
          ledgerName: input.expenseLedgerName,
          amount: input.grossAmount,
          narration:
            "Expense / taxable base before Direct Tax withholding.",
          metadata: {
            role: "EXPENSE_OR_TAXABLE_BASE",
          },
        },
        {
          entryType: "CREDIT",
          ledgerCode: input.partyLedgerCode,
          ledgerName: input.partyLedgerName,
          amount: netPartyAmount,
          narration:
            "Net amount payable to party after Direct Tax withholding.",
          metadata: {
            role: "NET_PARTY_PAYABLE",
          },
        },
        {
          entryType: "CREDIT",
          ledgerCode: input.tdsPayableLedgerCode,
          ledgerName: input.tdsPayableLedgerName,
          amount: input.taxAmount,
          narration:
            "Direct Tax withholding payable.",
          metadata: {
            role: "DIRECT_TAX_PAYABLE",
            withholdingCode: input.withholdingCode,
            sectionReference: input.sectionReference,
            paymentNatureCode: input.paymentNatureCode,
          },
        },
      ],
      metadata: input.metadata,
    };

    return {
      generated: true,
      applicable: true,
      instruction,
      reason:
        "Direct Tax posting instruction generated successfully.",
      metadata: input.metadata,
    };
  }
}