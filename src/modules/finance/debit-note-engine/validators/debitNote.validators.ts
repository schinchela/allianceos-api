import type { SettlementRequest } from "../../shared/entities";
import type {
  CancelDebitNoteInput,
  CreateDebitNoteInput,
  CreateDebitNoteLineInput,
  PostDebitNoteInput,
  UpdateDebitNoteInput,
} from "../entities";

function requiredString(value: unknown, message: string): string {
  if (typeof value !== "string" || !value.trim()) throw new Error(message);
  return value.trim();
}

function optionalString(value: unknown): string | undefined {
  if (value === undefined || value === null || typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

function positiveNumber(value: unknown, message: string): number {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) throw new Error(message);
  return number;
}

function optionalNonNegativeAmount(value: unknown): number | undefined {
  if (value === undefined || value === null) return undefined;
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error("Settlement adjustment amount cannot be negative.");
  }
  return amount;
}

function validateSettlements(settlements: SettlementRequest[] | undefined) {
  if (settlements === undefined) return undefined;
  if (!Array.isArray(settlements)) throw new Error("Settlements must be an array.");

  return settlements.map((settlement) => ({
    obligationId: requiredString(settlement.obligationId, "Settlement obligationId is required."),
    amount: positiveNumber(settlement.amount, "Settlement amount must be greater than zero."),
    discountAmount: optionalNonNegativeAmount(settlement.discountAmount),
    writeOffAmount: optionalNonNegativeAmount(settlement.writeOffAmount),
    taxAdjustmentAmount: optionalNonNegativeAmount(settlement.taxAdjustmentAmount),
    exchangeDifferenceAmount: optionalNonNegativeAmount(settlement.exchangeDifferenceAmount),
    remarks: optionalString(settlement.remarks),
  }));
}

function validateLine(line: CreateDebitNoteLineInput): CreateDebitNoteLineInput {
  return {
    creditAccountId: requiredString(line.creditAccountId, "Credit account is required."),
    amount: positiveNumber(line.amount, "Amount must be greater than zero."),
    taxProfileId: optionalString(line.taxProfileId),
    taxAmount: line.taxAmount === undefined ? 0 : Number(line.taxAmount),
    grossAmount: line.grossAmount === undefined ? Number(line.amount) : Number(line.grossAmount),
    narration: optionalString(line.narration),
    partyId: optionalString(line.partyId),
    costCenterId: optionalString(line.costCenterId),
    projectId: optionalString(line.projectId),
  };
}

export function validateCreateDebitNote(input: CreateDebitNoteInput): CreateDebitNoteInput {
  if (!Array.isArray(input.lines) || input.lines.length === 0) {
    throw new Error("At least one debit note line is required.");
  }

  return {
    organizationId: requiredString(input.organizationId, "Organization is required."),
    financialYearId: requiredString(input.financialYearId, "Financial year is required."),
    debitNoteDate: requiredString(input.debitNoteDate, "Debit note date is required."),
    referenceNumber: optionalString(input.referenceNumber),
    narration: optionalString(input.narration),
    partyId: optionalString(input.partyId),
    debitAccountId: requiredString(input.debitAccountId, "Debit account is required."),
    settlements: validateSettlements(input.settlements),
    lines: input.lines.map(validateLine),
  };
}

export function validateUpdateDebitNote(input: UpdateDebitNoteInput): UpdateDebitNoteInput {
  const output: UpdateDebitNoteInput = {};

  if (input.organizationId !== undefined) output.organizationId = requiredString(input.organizationId, "Organization is required.");
  if (input.financialYearId !== undefined) output.financialYearId = requiredString(input.financialYearId, "Financial year is required.");
  if (input.debitNoteDate !== undefined) output.debitNoteDate = requiredString(input.debitNoteDate, "Debit note date is required.");
  if (input.referenceNumber !== undefined) output.referenceNumber = optionalString(input.referenceNumber);
  if (input.narration !== undefined) output.narration = optionalString(input.narration);
  if (input.partyId !== undefined) output.partyId = optionalString(input.partyId);
  if (input.debitAccountId !== undefined) output.debitAccountId = requiredString(input.debitAccountId, "Debit account is required.");
  if (input.settlements !== undefined) output.settlements = validateSettlements(input.settlements);

  if (input.lines !== undefined) {
    if (!Array.isArray(input.lines) || input.lines.length === 0) {
      throw new Error("At least one debit note line is required.");
    }
    output.lines = input.lines.map(validateLine);
  }

  return output;
}

export function validatePostDebitNote(input: PostDebitNoteInput): PostDebitNoteInput {
  return {
    postingDate: optionalString(input.postingDate),
    narration: optionalString(input.narration),
    settlements: validateSettlements(input.settlements),
  };
}

export function validateCancelDebitNote(input: CancelDebitNoteInput): CancelDebitNoteInput {
  return {
    reason: requiredString(input.reason, "Cancellation reason is required."),
  };
}