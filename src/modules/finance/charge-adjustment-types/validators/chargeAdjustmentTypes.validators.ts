import { FinanceValidationError } from "../../shared/exceptions/FinanceValidationError";
import type {
  CreateChargeAdjustmentTypeDto,
  UpdateChargeAdjustmentTypeDto,
} from "../dto/chargeAdjustmentTypes.dto";
import type {
  ChargeAdjustmentCalculationBasis,
  ChargeAdjustmentEffect,
  ChargeAdjustmentLevel,
  ChargeAdjustmentPostingOrientation,
  ChargeAdjustmentStatus,
  ChargeAdjustmentTaxSequence,
  ChargeAdjustmentTransactionType,
} from "../types/chargeAdjustmentTypes.types";

type JsonObject = Record<string, unknown>;

const EFFECTS: readonly ChargeAdjustmentEffect[] = ["ADDITION", "DEDUCTION"];
const LEVELS: readonly ChargeAdjustmentLevel[] = ["HEADER", "LINE", "BOTH"];
const CALCULATION_BASES: readonly ChargeAdjustmentCalculationBasis[] = [
  "PERCENTAGE",
  "FIXED_AMOUNT",
  "FORMULA",
];
const TAX_SEQUENCES: readonly ChargeAdjustmentTaxSequence[] = [
  "BEFORE_TAX",
  "AFTER_TAX",
  "NON_TAXABLE",
];
const POSTING_ORIENTATIONS: readonly ChargeAdjustmentPostingOrientation[] = [
  "DEBIT",
  "CREDIT",
  "CONTEXTUAL",
];
const TRANSACTION_TYPES: readonly ChargeAdjustmentTransactionType[] = [
  "JOURNAL",
  "CONTRA",
  "RECEIPT",
  "PAYMENT",
  "ADVANCE_RECEIPT",
  "ADVANCE_PAYMENT",
  "REFUND",
  "SALES_INVOICE",
  "PURCHASE_INVOICE",
  "DEBIT_NOTE",
  "CREDIT_NOTE",
  "STATUTORY_SETTLEMENT",
  "OTHER",
];
const STATUSES: readonly ChargeAdjustmentStatus[] = ["ACTIVE", "INACTIVE"];

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requiredString(value: unknown, field: string, max = 160): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new FinanceValidationError({ [field]: "Required." });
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
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") {
    throw new FinanceValidationError({ [field]: "Must be a string or null." });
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
  if (value === undefined || value === null) {
    if (fallback !== undefined) return fallback;
    throw new FinanceValidationError({ [field]: "Required." });
  }
  if (typeof value !== "boolean") {
    throw new FinanceValidationError({ [field]: "Must be true or false." });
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
    (value === undefined || value === null || value === "") &&
    fallback !== undefined
  ) {
    return fallback;
  }
  const normalized = typeof value === "string"
    ? value.trim().toUpperCase()
    : "";
  if (!allowed.includes(normalized as T)) {
    throw new FinanceValidationError({
      [field]: `Must be ${allowed.join(", ")}.`,
    });
  }
  return normalized as T;
}

function dateValue(value: unknown, field: string): string | null {
  const result = optionalString(value, field, 10);
  if (result === null) return null;
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(result) ||
    Number.isNaN(Date.parse(`${result}T00:00:00.000Z`))
  ) {
    throw new FinanceValidationError({
      [field]: "Must be a YYYY-MM-DD date.",
    });
  }
  return result;
}

function metadata(value: unknown): Record<string, unknown> | null {
  if (value === undefined || value === null) return null;
  if (!isObject(value)) {
    throw new FinanceValidationError({ metadata: "Must be an object or null." });
  }
  return value;
}

function transactionTypes(value: unknown): ChargeAdjustmentTransactionType[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) {
    throw new FinanceValidationError({
      allowedTransactionTypes: "Must be an array.",
    });
  }
  return [
    ...new Set(
      value.map((item) =>
        enumValue(item, "allowedTransactionTypes", TRANSACTION_TYPES),
      ),
    ),
  ];
}

function positiveInteger(value: unknown, field: string): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new FinanceValidationError({
      [field]: "Must be a positive integer.",
    });
  }
  return parsed;
}

function validateDateOrder(
  effectiveFrom: string | null,
  effectiveTo: string | null,
): void {
  if (effectiveFrom && effectiveTo && effectiveTo < effectiveFrom) {
    throw new FinanceValidationError({
      effectiveTo: "Must be on or after effectiveFrom.",
    });
  }
}

export function validateCreateChargeAdjustmentTypeDto(
  value: unknown,
): CreateChargeAdjustmentTypeDto {
  if (!isObject(value)) {
    throw new FinanceValidationError({ body: "Must be an object." });
  }
  const effectiveFrom = dateValue(value.effectiveFrom, "effectiveFrom");
  const effectiveTo = dateValue(value.effectiveTo, "effectiveTo");
  validateDateOrder(effectiveFrom, effectiveTo);

  const taxableValueImpact = booleanValue(
    value.taxableValueImpact,
    "taxableValueImpact",
    false,
  );
  const taxSequence = enumValue(
    value.taxSequence,
    "taxSequence",
    TAX_SEQUENCES,
    taxableValueImpact ? "BEFORE_TAX" : "NON_TAXABLE",
  );
  if (!taxableValueImpact && taxSequence !== "NON_TAXABLE") {
    throw new FinanceValidationError({
      taxSequence: "Must be NON_TAXABLE when taxableValueImpact is false.",
    });
  }

  return {
    code: requiredString(value.code, "code", 80),
    name: requiredString(value.name, "name", 160),
    description: optionalString(value.description, "description", 500),
    effect: enumValue(value.effect, "effect", EFFECTS),
    applicabilityLevel: enumValue(
      value.applicabilityLevel,
      "applicabilityLevel",
      LEVELS,
    ),
    calculationBasis: enumValue(
      value.calculationBasis,
      "calculationBasis",
      CALCULATION_BASES,
    ),
    taxableValueImpact,
    taxSequence,
    defaultPostingAccountId: optionalString(
      value.defaultPostingAccountId,
      "defaultPostingAccountId",
      120,
    ),
    postingOrientation: enumValue(
      value.postingOrientation,
      "postingOrientation",
      POSTING_ORIENTATIONS,
      "CONTEXTUAL",
    ),
    allowedTransactionTypes: transactionTypes(value.allowedTransactionTypes),
    taxCode: optionalString(value.taxCode, "taxCode", 80),
    approvalRequired: booleanValue(
      value.approvalRequired,
      "approvalRequired",
      false,
    ),
    effectiveFrom,
    effectiveTo,
    metadata: metadata(value.metadata),
  };
}

export function validateUpdateChargeAdjustmentTypeDto(
  value: unknown,
): UpdateChargeAdjustmentTypeDto {
  if (!isObject(value)) {
    throw new FinanceValidationError({ body: "Must be an object." });
  }
  const result: UpdateChargeAdjustmentTypeDto = {
    expectedVersion: positiveInteger(value.expectedVersion, "expectedVersion"),
  };
  if ("code" in value) result.code = requiredString(value.code, "code", 80);
  if ("name" in value) result.name = requiredString(value.name, "name", 160);
  if ("description" in value) {
    result.description = optionalString(value.description, "description", 500);
  }
  if ("effect" in value) result.effect = enumValue(value.effect, "effect", EFFECTS);
  if ("applicabilityLevel" in value) {
    result.applicabilityLevel = enumValue(
      value.applicabilityLevel,
      "applicabilityLevel",
      LEVELS,
    );
  }
  if ("calculationBasis" in value) {
    result.calculationBasis = enumValue(
      value.calculationBasis,
      "calculationBasis",
      CALCULATION_BASES,
    );
  }
  if ("taxableValueImpact" in value) {
    result.taxableValueImpact = booleanValue(
      value.taxableValueImpact,
      "taxableValueImpact",
    );
  }
  if ("taxSequence" in value) {
    result.taxSequence = enumValue(
      value.taxSequence,
      "taxSequence",
      TAX_SEQUENCES,
    );
  }
  if ("defaultPostingAccountId" in value) {
    result.defaultPostingAccountId = optionalString(
      value.defaultPostingAccountId,
      "defaultPostingAccountId",
      120,
    );
  }
  if ("postingOrientation" in value) {
    result.postingOrientation = enumValue(
      value.postingOrientation,
      "postingOrientation",
      POSTING_ORIENTATIONS,
    );
  }
  if ("allowedTransactionTypes" in value) {
    result.allowedTransactionTypes = transactionTypes(
      value.allowedTransactionTypes,
    );
  }
  if ("taxCode" in value) {
    result.taxCode = optionalString(value.taxCode, "taxCode", 80);
  }
  if ("approvalRequired" in value) {
    result.approvalRequired = booleanValue(
      value.approvalRequired,
      "approvalRequired",
    );
  }
  if ("effectiveFrom" in value) {
    result.effectiveFrom = dateValue(value.effectiveFrom, "effectiveFrom");
  }
  if ("effectiveTo" in value) {
    result.effectiveTo = dateValue(value.effectiveTo, "effectiveTo");
  }
  if ("metadata" in value) result.metadata = metadata(value.metadata);
  if ("status" in value) {
    result.status = enumValue(value.status, "status", STATUSES);
  }
  return result;
}
