import type {
  PreviewLedgerLineInput,
  PreviewPartyMovementInput,
  TransactionImpactPreviewInput,
} from "../entities/transactionFoundation.types";

export interface VoucherPreviewLine {
  accountId: string;
  partyId?: string | null;
  debitAmount: number;
  creditAmount: number;
  narration?: string | null;
  sourceLabel?: string | null;
}

export interface VoucherPreviewDefinition {
  documentType: string;
  currencyCode: string;
  grossAmount: number;
  taxableAmount?: number;
  taxAmount?: number;
  netAmount: number;
  lines: VoucherPreviewLine[];
  partyMovements?: PreviewPartyMovementInput[];
}

function amount(value: unknown): number {
  const normalized = Number(value ?? 0);

  return Number.isFinite(normalized)
    ? Math.round((normalized + Number.EPSILON) * 100) / 100
    : 0;
}

export function buildVoucherImpactInput(
  definition: VoucherPreviewDefinition,
): TransactionImpactPreviewInput {
  const ledgerLines: PreviewLedgerLineInput[] =
    definition.lines.map((line) => ({
      accountId: line.accountId,
      partyId: line.partyId ?? null,
      debitAmount: amount(line.debitAmount),
      creditAmount: amount(line.creditAmount),
      narration: line.narration ?? null,
      source: "MANUAL_SELECTION",
      sourceLabel:
        line.sourceLabel ??
        "Selected from Chart of Accounts",
    }));

  return {
    documentType: definition.documentType,
    currencyCode:
      definition.currencyCode.trim().toUpperCase() || "INR",
    grossAmount: amount(definition.grossAmount),
    discountAmount: 0,
    adjustmentAmount: 0,
    taxableAmount: amount(
      definition.taxableAmount ?? definition.grossAmount,
    ),
    taxAmount: amount(definition.taxAmount),
    withholdingAmount: 0,
    roundOffAmount: 0,
    netAmount: amount(definition.netAmount),
    allocatedAmount: 0,
    outstandingAmount: amount(definition.netAmount),
    ledgerLines,
    partyMovements: definition.partyMovements ?? [],
    unallocatedAmount: 0,
    toleranceAmount: 0,
    writeOffAmount: 0,
  };
}
