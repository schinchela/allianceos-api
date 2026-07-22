import type {
  CancelCreditNoteInput,
  CreateCreditNoteInput,
  CreateCreditNoteLineInput,
  CreditNoteType,
  PostCreditNoteInput,
  UpdateCreditNoteInput,
} from "../entities";

function requiredString(value: unknown, message: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(message);
  }

  return value.trim();
}

function optionalString(value: unknown): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (typeof value !== "string") {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

function positiveNumber(value: unknown, message: string): number {
  const number = Number(value);

  if (!Number.isFinite(number) || number <= 0) {
    throw new Error(message);
  }

  return number;
}

function optionalNonNegativeNumber(value: unknown): number | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  const number = Number(value);

  if (!Number.isFinite(number) || number < 0) {
    throw new Error("Settlement adjustment amount cannot be negative.");
  }

  return number;
}

function requiredCreditNoteType(value: unknown): CreditNoteType {
  const noteType = requiredString(
    value,
    "Credit note type is required.",
  );

  if (noteType !== "CUSTOMER" && noteType !== "VENDOR") {
    throw new Error("Credit note type must be CUSTOMER or VENDOR.");
  }

  return noteType;
}

function validateSettlements(
  settlements: PostCreditNoteInput["settlements"],
): PostCreditNoteInput["settlements"] {
  if (settlements === undefined) {
    return undefined;
  }

  if (!Array.isArray(settlements)) {
    throw new Error("Settlements must be an array.");
  }

  return settlements.map((settlement) => ({
    obligationId: requiredString(
      settlement.obligationId,
      "Settlement obligation ID is required.",
    ),
    amount: positiveNumber(
      settlement.amount,
      "Settlement amount must be greater than zero.",
    ),
    discountAmount: optionalNonNegativeNumber(settlement.discountAmount),
    writeOffAmount: optionalNonNegativeNumber(settlement.writeOffAmount),
    taxAdjustmentAmount: optionalNonNegativeNumber(
      settlement.taxAdjustmentAmount,
    ),
    exchangeDifferenceAmount: optionalNonNegativeNumber(
      settlement.exchangeDifferenceAmount,
    ),
    remarks: optionalString(settlement.remarks),
  }));
}

function validateLine(
  line: CreateCreditNoteLineInput,
): CreateCreditNoteLineInput {
  return {
    debitAccountId: requiredString(
      line.debitAccountId,
      "Debit account is required.",
    ),

    amount: positiveNumber(
      line.amount,
      "Amount must be greater than zero.",
    ),

    taxProfileId: optionalString(line.taxProfileId),

    taxAmount:
      line.taxAmount === undefined
        ? 0
        : Number(line.taxAmount),

    grossAmount:
      line.grossAmount === undefined
        ? Number(line.amount)
        : Number(line.grossAmount),

    narration: optionalString(line.narration),
    partyId: optionalString(line.partyId),
    costCenterId: optionalString(line.costCenterId),
    projectId: optionalString(line.projectId),
  };
}

export function validateCreateCreditNote(
  input: CreateCreditNoteInput,
): CreateCreditNoteInput {
  if (!Array.isArray(input.lines) || input.lines.length === 0) {
    throw new Error("At least one credit note line is required.");
  }

  return {
    organizationId: requiredString(
      input.organizationId,
      "Organization is required.",
    ),

    financialYearId: requiredString(
      input.financialYearId,
      "Financial year is required.",
    ),

    creditNoteDate: requiredString(
      input.creditNoteDate,
      "Credit note date is required.",
    ),

    creditNoteType: requiredCreditNoteType(input.creditNoteType),

    referenceNumber: optionalString(input.referenceNumber),
    narration: optionalString(input.narration),
    partyId: optionalString(input.partyId),

    creditAccountId: requiredString(
      input.creditAccountId,
      "Credit account is required.",
    ),

    lines: input.lines.map(validateLine),
  };
}

export function validateUpdateCreditNote(
  input: UpdateCreditNoteInput,
): UpdateCreditNoteInput {
  const output: UpdateCreditNoteInput = {};

  if (input.organizationId !== undefined) {
    output.organizationId = requiredString(
      input.organizationId,
      "Organization is required.",
    );
  }

  if (input.financialYearId !== undefined) {
    output.financialYearId = requiredString(
      input.financialYearId,
      "Financial year is required.",
    );
  }

  if (input.creditNoteDate !== undefined) {
    output.creditNoteDate = requiredString(
      input.creditNoteDate,
      "Credit note date is required.",
    );
  }

  if (input.creditNoteType !== undefined) {
    output.creditNoteType = requiredCreditNoteType(input.creditNoteType);
  }

  if (input.referenceNumber !== undefined) {
    output.referenceNumber = optionalString(input.referenceNumber);
  }

  if (input.narration !== undefined) {
    output.narration = optionalString(input.narration);
  }

  if (input.partyId !== undefined) {
    output.partyId = optionalString(input.partyId);
  }

  if (input.creditAccountId !== undefined) {
    output.creditAccountId = requiredString(
      input.creditAccountId,
      "Credit account is required.",
    );
  }

  if (input.lines !== undefined) {
    if (!Array.isArray(input.lines) || input.lines.length === 0) {
      throw new Error("At least one credit note line is required.");
    }

    output.lines = input.lines.map(validateLine);
  }

  return output;
}

export function validatePostCreditNote(
  input: PostCreditNoteInput,
): PostCreditNoteInput {
  return {
    postingDate: optionalString(input.postingDate),
    narration: optionalString(input.narration),
    settlements: validateSettlements(input.settlements),
  };
}

export function validateCancelCreditNote(
  input: CancelCreditNoteInput,
): CancelCreditNoteInput {
  return {
    reason: requiredString(
      input.reason,
      "Cancellation reason is required.",
    ),
  };
}