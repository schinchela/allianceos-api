import { FinanceValidationError } from "../../shared/exceptions/FinanceValidationError";
import type {
  AccountResolutionPurpose,
  TransactionImpactPreviewInput,
} from "../entities/transactionFoundation.types";

const RESOLUTION_PURPOSES: readonly AccountResolutionPurpose[] = [
  "RECEIVABLE_CONTROL",
  "PAYABLE_CONTROL",
  "ADVANCE_RECEIVED",
  "ADVANCE_PAID",
  "RECEIPT_SETTLEMENT",
  "PAYMENT_SETTLEMENT",
  "ROUND_OFF",
  "BANK_CHARGES",
  "SUSPENSE",
  "MANUAL_POSTING",
];

function requiredText(value: unknown, field: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new FinanceValidationError({ [field]: "Required." });
  }

  return value.trim();
}

function optionalText(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function amount(value: unknown, field: string, defaultValue = 0): number {
  if (value === undefined || value === null || value === "") return defaultValue;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new FinanceValidationError({ [field]: "Must be a non-negative number." });
  }
  return parsed;
}

export function validateResolveAccountInput(body: Record<string, unknown>) {
  const purpose = requiredText(body.purpose, "purpose").toUpperCase();
  if (!RESOLUTION_PURPOSES.includes(purpose as AccountResolutionPurpose)) {
    throw new FinanceValidationError({
      purpose: `Must be ${RESOLUTION_PURPOSES.join(", ")}.`,
    });
  }

  return {
    purpose: purpose as AccountResolutionPurpose,
    partyId: optionalText(body.partyId),
    explicitAccountId: optionalText(body.explicitAccountId),
    settlementAccountId: optionalText(body.settlementAccountId),
  };
}

export function validatePreviewInput(
  body: Record<string, unknown>,
): TransactionImpactPreviewInput {
  const ledgerLines = Array.isArray(body.ledgerLines) ? body.ledgerLines : null;
  if (!ledgerLines || ledgerLines.length === 0) {
    throw new FinanceValidationError({ ledgerLines: "At least one ledger line is required." });
  }

  return {
    documentType: requiredText(body.documentType, "documentType").toUpperCase(),
    currencyCode: requiredText(body.currencyCode, "currencyCode").toUpperCase(),
    grossAmount: amount(body.grossAmount, "grossAmount"),
    discountAmount: amount(body.discountAmount, "discountAmount"),
    adjustmentAmount: amount(body.adjustmentAmount, "adjustmentAmount"),
    taxableAmount: amount(body.taxableAmount, "taxableAmount"),
    taxAmount: amount(body.taxAmount, "taxAmount"),
    withholdingAmount: amount(body.withholdingAmount, "withholdingAmount"),
    roundOffAmount: amount(body.roundOffAmount, "roundOffAmount"),
    netAmount: amount(body.netAmount, "netAmount"),
    allocatedAmount: amount(body.allocatedAmount, "allocatedAmount"),
    outstandingAmount: amount(body.outstandingAmount, "outstandingAmount"),
    unallocatedAmount: amount(body.unallocatedAmount, "unallocatedAmount"),
    toleranceAmount: amount(body.toleranceAmount, "toleranceAmount"),
    writeOffAmount: amount(body.writeOffAmount, "writeOffAmount"),
    ledgerLines: ledgerLines.map((raw, index) => {
      const row = raw as Record<string, unknown>;
      const debitAmount = amount(row.debitAmount, `ledgerLines.${index}.debitAmount`);
      const creditAmount = amount(row.creditAmount, `ledgerLines.${index}.creditAmount`);
      if ((debitAmount > 0 && creditAmount > 0) || (debitAmount === 0 && creditAmount === 0)) {
        throw new FinanceValidationError({
          [`ledgerLines.${index}`]: "Exactly one of debitAmount or creditAmount must be greater than zero.",
        });
      }
      return {
        accountId: requiredText(row.accountId, `ledgerLines.${index}.accountId`),
        partyId: optionalText(row.partyId),
        debitAmount,
        creditAmount,
        narration: optionalText(row.narration),
        source:
          typeof row.source === "string"
            ? (row.source.toUpperCase() as any)
            : "MANUAL_SELECTION",
        sourceLabel: optionalText(row.sourceLabel),
      };
    }),
    partyMovements: Array.isArray(body.partyMovements)
      ? body.partyMovements.map((raw, index) => {
          const row = raw as Record<string, unknown>;
          const movementAmount = Number(row.movementAmount);
          if (!Number.isFinite(movementAmount)) {
            throw new FinanceValidationError({
              [`partyMovements.${index}.movementAmount`]: "Must be a valid number.",
            });
          }
          return {
            partyId: requiredText(row.partyId, `partyMovements.${index}.partyId`),
            movementAmount,
          };
        })
      : [],
    settlementAllocations: Array.isArray(body.settlementAllocations)
      ? body.settlementAllocations.map((raw, index) => {
          const row = raw as Record<string, unknown>;
          return {
            documentNumber: requiredText(
              row.documentNumber,
              `settlementAllocations.${index}.documentNumber`,
            ),
            originalAmount: amount(
              row.originalAmount,
              `settlementAllocations.${index}.originalAmount`,
            ),
            currentOutstanding: amount(
              row.currentOutstanding,
              `settlementAllocations.${index}.currentOutstanding`,
            ),
            allocatedAmount: amount(
              row.allocatedAmount,
              `settlementAllocations.${index}.allocatedAmount`,
            ),
          };
        })
      : [],
  };
}
