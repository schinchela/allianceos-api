import { FinanceValidationError } from "../../shared/exceptions/FinanceValidationError";

import type {
  CreatePaymentMethodDto,
  UpdatePaymentMethodDto,
} from "../dto/paymentMethods.dto";

import type {
  PaymentMethodDirection,
  PaymentMethodFamily,
  PaymentMethodStatus,
  PaymentMethodTransactionType,
} from "../types/paymentMethods.types";

type JsonObject = Record<string, unknown>;

const FAMILY: readonly PaymentMethodFamily[] = [
  "CASH",
  "BANK_TRANSFER",
  "CHEQUE",
  "CARD",
  "UPI",
  "DIRECT_DEBIT",
  "WALLET",
  "CLEARING",
  "OTHER",
];

const DIRECTION: readonly PaymentMethodDirection[] = [
  "INBOUND",
  "OUTBOUND",
  "BOTH",
];

const STATUS: readonly PaymentMethodStatus[] = [
  "ACTIVE",
  "INACTIVE",
];

const TRANSACTION_TYPES: readonly PaymentMethodTransactionType[] = [
  "RECEIPT",
  "PAYMENT",
  "ADVANCE_RECEIPT",
  "ADVANCE_PAYMENT",
  "REFUND",
  "STATUTORY_SETTLEMENT",
  "OTHER",
];

function isObject(
  value: unknown,
): value is JsonObject {
  return typeof value === "object" &&
    value !== null &&
    !Array.isArray(value);
}

function requiredString(
  value: unknown,
  field: string,
  max = 160,
): string {
  if (
    typeof value !== "string" ||
    !value.trim()
  ) {
    throw new FinanceValidationError({
      [field]: "Required.",
    });
  }

  const result = value.trim();

  if (result.length > max) {
    throw new FinanceValidationError({
      [field]: `Must not exceed ${max} characters.`,
    });
  }

  return result;
}

function optionalString(
  value: unknown,
  field: string,
  max = 500,
): string | null {
  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    return null;
  }

  if (typeof value !== "string") {
    throw new FinanceValidationError({
      [field]: "Must be a string or null.",
    });
  }

  const result = value.trim();

  if (result.length > max) {
    throw new FinanceValidationError({
      [field]: `Must not exceed ${max} characters.`,
    });
  }

  return result || null;
}

function booleanValue(
  value: unknown,
  field: string,
  fallback?: boolean,
): boolean {
  if (
    value === undefined ||
    value === null
  ) {
    if (fallback !== undefined) {
      return fallback;
    }

    throw new FinanceValidationError({
      [field]: "Required.",
    });
  }

  if (typeof value !== "boolean") {
    throw new FinanceValidationError({
      [field]: "Must be true or false.",
    });
  }

  return value;
}

function enumValue<T extends string>(
  value: unknown,
  field: string,
  allowed: readonly T[],
  fallback?: T,
): T {
  if (
    (value === undefined ||
      value === null ||
      value === "") &&
    fallback !== undefined
  ) {
    return fallback;
  }

  const result =
    typeof value === "string"
      ? value.trim().toUpperCase()
      : "";

  if (!allowed.includes(result as T)) {
    throw new FinanceValidationError({
      [field]: `Must be ${allowed.join(", ")}.`,
    });
  }

  return result as T;
}

function positiveInteger(
  value: unknown,
  field: string,
): number {
  const result = Number(value);

  if (
    !Number.isInteger(result) ||
    result < 1
  ) {
    throw new FinanceValidationError({
      [field]: "Must be a positive integer.",
    });
  }

  return result;
}

function metadata(
  value: unknown,
): Record<string, unknown> | null {
  if (
    value === undefined ||
    value === null
  ) {
    return null;
  }

  if (!isObject(value)) {
    throw new FinanceValidationError({
      metadata: "Must be an object or null.",
    });
  }

  return value;
}

function transactionTypes(
  value: unknown,
): PaymentMethodTransactionType[] {
  if (
    value === undefined ||
    value === null
  ) {
    return [];
  }

  if (!Array.isArray(value)) {
    throw new FinanceValidationError({
      supportedTransactionTypes:
        "Must be an array.",
    });
  }

  const result = value.map((item) =>
    enumValue(
      item,
      "supportedTransactionTypes",
      TRANSACTION_TYPES,
    ),
  );

  return [...new Set(result)];
}

export function validateCreatePaymentMethodDto(
  value: unknown,
): CreatePaymentMethodDto {
  if (!isObject(value)) {
    throw new FinanceValidationError({
      body: "Request body must be a JSON object.",
    });
  }

  return {
    code: requiredString(value.code, "code", 80),
    name: requiredString(value.name, "name", 160),
    description: optionalString(
      value.description,
      "description",
      500,
    ),
    methodFamily: enumValue(
      value.methodFamily,
      "methodFamily",
      FAMILY,
    ),
    direction: enumValue(
      value.direction,
      "direction",
      DIRECTION,
      "BOTH",
    ),
    defaultSettlementAccountId: optionalString(
      value.defaultSettlementAccountId,
      "defaultSettlementAccountId",
      160,
    ),
    requiresInstrumentNumber: booleanValue(
      value.requiresInstrumentNumber,
      "requiresInstrumentNumber",
      false,
    ),
    requiresInstrumentDate: booleanValue(
      value.requiresInstrumentDate,
      "requiresInstrumentDate",
      false,
    ),
    requiresMaturityDate: booleanValue(
      value.requiresMaturityDate,
      "requiresMaturityDate",
      false,
    ),
    requiresBankReference: booleanValue(
      value.requiresBankReference,
      "requiresBankReference",
      false,
    ),
    requiresTransactionReference: booleanValue(
      value.requiresTransactionReference,
      "requiresTransactionReference",
      false,
    ),
    clearingRequired: booleanValue(
      value.clearingRequired,
      "clearingRequired",
      false,
    ),
    reconciliationRequired: booleanValue(
      value.reconciliationRequired,
      "reconciliationRequired",
      false,
    ),
    cashEquivalent: booleanValue(
      value.cashEquivalent,
      "cashEquivalent",
      false,
    ),
    supportedTransactionTypes: transactionTypes(
      value.supportedTransactionTypes,
    ),
    metadata: metadata(value.metadata),
  };
}

export function validateUpdatePaymentMethodDto(
  value: unknown,
): UpdatePaymentMethodDto {
  if (!isObject(value)) {
    throw new FinanceValidationError({
      body: "Request body must be a JSON object.",
    });
  }

  const result: UpdatePaymentMethodDto = {
    expectedVersion: positiveInteger(
      value.expectedVersion,
      "expectedVersion",
    ),
  };

  if (value.code !== undefined) {
    result.code = requiredString(
      value.code,
      "code",
      80,
    );
  }

  if (value.name !== undefined) {
    result.name = requiredString(
      value.name,
      "name",
      160,
    );
  }

  if (value.description !== undefined) {
    result.description = optionalString(
      value.description,
      "description",
      500,
    );
  }

  if (value.methodFamily !== undefined) {
    result.methodFamily = enumValue(
      value.methodFamily,
      "methodFamily",
      FAMILY,
    );
  }

  if (value.direction !== undefined) {
    result.direction = enumValue(
      value.direction,
      "direction",
      DIRECTION,
    );
  }

  if (
    value.defaultSettlementAccountId !==
    undefined
  ) {
    result.defaultSettlementAccountId =
      optionalString(
        value.defaultSettlementAccountId,
        "defaultSettlementAccountId",
        160,
      );
  }

  const booleanFields = [
    "requiresInstrumentNumber",
    "requiresInstrumentDate",
    "requiresMaturityDate",
    "requiresBankReference",
    "requiresTransactionReference",
    "clearingRequired",
    "reconciliationRequired",
    "cashEquivalent",
  ] as const;

  for (const field of booleanFields) {
    if (value[field] !== undefined) {
      result[field] = booleanValue(
        value[field],
        field,
      );
    }
  }

  if (
    value.supportedTransactionTypes !==
    undefined
  ) {
    result.supportedTransactionTypes =
      transactionTypes(
        value.supportedTransactionTypes,
      );
  }

  if (value.metadata !== undefined) {
    result.metadata = metadata(value.metadata);
  }

  if (value.status !== undefined) {
    result.status = enumValue(
      value.status,
      "status",
      STATUS,
    );
  }

  return result;
}
