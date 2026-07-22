import type {
  CancelContraVoucherInput,
  ContraTransferMode,
  CreateContraVoucherInput,
  PostContraVoucherInput,
  UpdateContraVoucherInput,
} from "../entities";

const TRANSFER_MODES: ContraTransferMode[] = [
  "CASH_TO_BANK",
  "BANK_TO_CASH",
  "BANK_TO_BANK",
  "CASH_TO_CASH",
];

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

function positiveAmount(value: unknown, message: string): number {
  const amount = Number(value);

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error(message);
  }

  return amount;
}

function validateTransferMode(value: unknown): ContraTransferMode {
  if (typeof value !== "string") {
    throw new Error("Transfer mode is required.");
  }

  const mode = value.trim().toUpperCase() as ContraTransferMode;

  if (!TRANSFER_MODES.includes(mode)) {
    throw new Error("Invalid transfer mode.");
  }

  return mode;
}

export function validateCreateContraVoucher(
  input: CreateContraVoucherInput,
): CreateContraVoucherInput {
  return {
    organizationId: requiredString(input.organizationId, "Organization is required."),
    financialYearId: requiredString(input.financialYearId, "Financial year is required."),
    voucherDate: requiredString(input.voucherDate, "Voucher date is required."),
    referenceNumber: optionalString(input.referenceNumber),
    narration: optionalString(input.narration),
    fromAccountId: requiredString(input.fromAccountId, "From account is required."),
    toAccountId: requiredString(input.toAccountId, "To account is required."),
    transferMode: validateTransferMode(input.transferMode),
    amount: positiveAmount(input.amount, "Contra voucher amount must be greater than zero."),
    instrumentNumber: optionalString(input.instrumentNumber),
    instrumentDate: optionalString(input.instrumentDate),
    bankReferenceNumber: optionalString(input.bankReferenceNumber),
  };
}

export function validateUpdateContraVoucher(
  input: UpdateContraVoucherInput,
): UpdateContraVoucherInput {
  const output: UpdateContraVoucherInput = {};

  if (input.organizationId !== undefined) {
    output.organizationId = requiredString(input.organizationId, "Organization is required.");
  }

  if (input.financialYearId !== undefined) {
    output.financialYearId = requiredString(input.financialYearId, "Financial year is required.");
  }

  if (input.voucherDate !== undefined) {
    output.voucherDate = requiredString(input.voucherDate, "Voucher date is required.");
  }

  if (input.referenceNumber !== undefined) {
    output.referenceNumber = optionalString(input.referenceNumber);
  }

  if (input.narration !== undefined) {
    output.narration = optionalString(input.narration);
  }

  if (input.fromAccountId !== undefined) {
    output.fromAccountId = requiredString(input.fromAccountId, "From account is required.");
  }

  if (input.toAccountId !== undefined) {
    output.toAccountId = requiredString(input.toAccountId, "To account is required.");
  }

  if (input.transferMode !== undefined) {
    output.transferMode = validateTransferMode(input.transferMode);
  }

  if (input.amount !== undefined) {
    output.amount = positiveAmount(
      input.amount,
      "Contra voucher amount must be greater than zero.",
    );
  }

  if (input.instrumentNumber !== undefined) {
    output.instrumentNumber = optionalString(input.instrumentNumber);
  }

  if (input.instrumentDate !== undefined) {
    output.instrumentDate = optionalString(input.instrumentDate);
  }

  if (input.bankReferenceNumber !== undefined) {
    output.bankReferenceNumber = optionalString(input.bankReferenceNumber);
  }

  return output;
}

export function validatePostContraVoucher(
  input: PostContraVoucherInput,
): PostContraVoucherInput {
  return {
    postingDate: optionalString(input.postingDate),
    narration: optionalString(input.narration),
  };
}

export function validateCancelContraVoucher(
  input: CancelContraVoucherInput,
): CancelContraVoucherInput {
  return {
    reason: requiredString(input.reason, "Cancellation reason is required."),
  };
}