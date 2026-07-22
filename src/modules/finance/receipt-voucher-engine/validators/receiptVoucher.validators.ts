import type { SettlementRequest } from "../../shared/entities";
import type {
  CancelReceiptVoucherInput,
  CreateReceiptVoucherInput,
  PostReceiptVoucherInput,
  ReceiptMode,
  UpdateReceiptVoucherInput,
} from "../entities";

const RECEIPT_MODES: ReceiptMode[] = [
  "CASH",
  "BANK",
  "CHEQUE",
  "UPI",
  "CARD",
  "NEFT",
  "RTGS",
  "IMPS",
  "OTHER",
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

  return trimmed.length ? trimmed : undefined;
}

function positiveAmount(value: unknown, message: string): number {
  const amount = Number(value);

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error(message);
  }

  return amount;
}

function optionalNonNegativeAmount(value: unknown): number | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  const amount = Number(value);

  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error("Settlement adjustment amount cannot be negative.");
  }

  return amount;
}

function validateReceiptMode(value: unknown): ReceiptMode {
  if (typeof value !== "string") {
    throw new Error("Receipt mode is required.");
  }

  const mode = value.trim().toUpperCase() as ReceiptMode;

  if (!RECEIPT_MODES.includes(mode)) {
    throw new Error("Invalid receipt mode.");
  }

  return mode;
}

function validateSettlements(
  settlements: SettlementRequest[] | undefined,
): SettlementRequest[] | undefined {
  if (settlements === undefined) {
    return undefined;
  }

  if (!Array.isArray(settlements)) {
    throw new Error("Settlements must be an array.");
  }

  return settlements.map((settlement) => ({
    obligationId: requiredString(
      settlement.obligationId,
      "Settlement obligationId is required.",
    ),
    amount: positiveAmount(
      settlement.amount,
      "Settlement amount must be greater than zero.",
    ),
    discountAmount: optionalNonNegativeAmount(settlement.discountAmount),
    writeOffAmount: optionalNonNegativeAmount(settlement.writeOffAmount),
    taxAdjustmentAmount: optionalNonNegativeAmount(
      settlement.taxAdjustmentAmount,
    ),
    exchangeDifferenceAmount: optionalNonNegativeAmount(
      settlement.exchangeDifferenceAmount,
    ),
    remarks: optionalString(settlement.remarks),
  }));
}


const SETTLEMENT_TREATMENTS = [
  "MANUAL",
  "AUTO_FIFO",
  "AUTO_DUE_DATE",
  "AUTO_REFERENCE",
  "ADVANCE",
] as const;

function validateSettlementTreatment(
  value: unknown,
): (typeof SETTLEMENT_TREATMENTS)[number] | undefined {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  if (typeof value !== "string") {
    throw new Error("Settlement treatment must be a string.");
  }

  const treatment = value.trim().toUpperCase() as
    (typeof SETTLEMENT_TREATMENTS)[number];

  if (!SETTLEMENT_TREATMENTS.includes(treatment)) {
    throw new Error("Invalid settlement treatment.");
  }

  return treatment;
}

function validateSettlementTreatmentConsistency(params: {
  treatment?: (typeof SETTLEMENT_TREATMENTS)[number];
  settlements?: SettlementRequest[];
}): void {
  const settlements = params.settlements ?? [];

  if (params.treatment === "MANUAL" && settlements.length === 0) {
    throw new Error(
      "Manual settlement treatment requires at least one invoice allocation.",
    );
  }

  if (params.treatment === "ADVANCE" && settlements.length > 0) {
    throw new Error(
      "Advance settlement treatment cannot include invoice allocations.",
    );
  }
}

export function validateCreateReceiptVoucher(
  input: CreateReceiptVoucherInput,
): CreateReceiptVoucherInput {
  const lines = Array.isArray(input.lines) ? input.lines : [];

  if (lines.length === 0) {
    throw new Error("Receipt voucher must contain at least one line.");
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
    voucherDate: requiredString(
      input.voucherDate,
      "Voucher date is required.",
    ),
    receiptMode: validateReceiptMode(input.receiptMode),
    receiptAccountId: requiredString(
      input.receiptAccountId,
      "Receipt account is required.",
    ),
    payerPartyId: optionalString(input.payerPartyId),
    referenceNumber: optionalString(input.referenceNumber),
    narration: optionalString(input.narration),
    instrumentNumber: optionalString(input.instrumentNumber),
    instrumentDate: optionalString(input.instrumentDate),
    bankReferenceNumber: optionalString(input.bankReferenceNumber),
    settlements: validateSettlements(input.settlements),

    lines: lines.map((line) => ({
      incomeAccountId: requiredString(
        line.incomeAccountId,
        "Income account is required.",
      ),
      amount: positiveAmount(
        line.amount,
        "Receipt voucher line amount must be greater than zero.",
      ),
      narration: optionalString(line.narration),
      partyId: optionalString(line.partyId),
      costCenterId: optionalString(line.costCenterId),
      projectId: optionalString(line.projectId),
    })),
  };
}

export function validateUpdateReceiptVoucher(
  input: UpdateReceiptVoucherInput,
): UpdateReceiptVoucherInput {
  const output: UpdateReceiptVoucherInput = {};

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

  if (input.voucherDate !== undefined) {
    output.voucherDate = requiredString(
      input.voucherDate,
      "Voucher date is required.",
    );
  }

  if (input.receiptMode !== undefined) {
    output.receiptMode = validateReceiptMode(input.receiptMode);
  }

  if (input.receiptAccountId !== undefined) {
    output.receiptAccountId = requiredString(
      input.receiptAccountId,
      "Receipt account is required.",
    );
  }

  if (input.payerPartyId !== undefined) {
    output.payerPartyId = optionalString(input.payerPartyId);
  }

  if (input.referenceNumber !== undefined) {
    output.referenceNumber = optionalString(input.referenceNumber);
  }

  if (input.narration !== undefined) {
    output.narration = optionalString(input.narration);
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

  if (input.settlements !== undefined) {
    output.settlements = validateSettlements(input.settlements);
  }

  if (input.lines !== undefined) {
    if (!Array.isArray(input.lines) || input.lines.length === 0) {
      throw new Error("Receipt voucher must contain at least one line.");
    }

    output.lines = input.lines.map((line) => ({
      incomeAccountId: requiredString(
        line.incomeAccountId,
        "Income account is required.",
      ),
      amount: positiveAmount(
        line.amount,
        "Receipt voucher line amount must be greater than zero.",
      ),
      narration: optionalString(line.narration),
      partyId: optionalString(line.partyId),
      costCenterId: optionalString(line.costCenterId),
      projectId: optionalString(line.projectId),
    }));
  }

  return output;
}

export function validatePostReceiptVoucher(
  input: PostReceiptVoucherInput,
): PostReceiptVoucherInput {
  const settlementTreatment =
    validateSettlementTreatment(input.settlementTreatment);
  const settlements = validateSettlements(input.settlements);

  validateSettlementTreatmentConsistency({
    treatment: settlementTreatment,
    settlements,
  });

  return {
    postingDate: optionalString(input.postingDate),
    narration: optionalString(input.narration),
    settlementTreatment,
    settlements,
  };
}

export function validateCancelReceiptVoucher(
  input: CancelReceiptVoucherInput,
): CancelReceiptVoucherInput {
  return {
    reason: requiredString(
      input.reason,
      "Cancellation reason is required.",
    ),
  };
}