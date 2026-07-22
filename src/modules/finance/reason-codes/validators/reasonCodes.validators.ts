import { FinanceValidationError } from "../../shared/exceptions/FinanceValidationError";
import type { CreateReasonCodeDto, UpdateReasonCodeDto } from "../dto/reasonCodes.dto";
import type { ReasonCodeCategory, ReasonCodeStatus, ReasonCodeTransactionType } from "../types/reasonCodes.types";

type JsonObject = Record<string, unknown>;

const CATEGORIES: readonly ReasonCodeCategory[] = [
  "REVERSAL", "CANCELLATION", "WRITE_OFF", "ADJUSTMENT", "REFUND",
  "PAYMENT_DIFFERENCE", "DEBIT_NOTE", "CREDIT_NOTE", "SETTLEMENT_EXCEPTION",
  "MANUAL_OVERRIDE", "OTHER",
];

const TRANSACTION_TYPES: readonly ReasonCodeTransactionType[] = [
  "JOURNAL", "CONTRA", "RECEIPT", "PAYMENT", "ADVANCE_RECEIPT", "ADVANCE_PAYMENT",
  "REFUND", "SALES_INVOICE", "PURCHASE_INVOICE", "DEBIT_NOTE", "CREDIT_NOTE",
  "STATUTORY_SETTLEMENT", "OTHER",
];

const STATUSES: readonly ReasonCodeStatus[] = ["ACTIVE", "INACTIVE"];

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function requiredString(value: unknown, field: string, max = 160): string {
  if (typeof value !== "string" || !value.trim()) throw new FinanceValidationError({ [field]: "Required." });
  const result = value.trim();
  if (result.length > max) throw new FinanceValidationError({ [field]: `Must not exceed ${max} characters.` });
  return result;
}
function optionalString(value: unknown, field: string, max = 500): string | null {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") throw new FinanceValidationError({ [field]: "Must be a string or null." });
  const result = value.trim();
  if (result.length > max) throw new FinanceValidationError({ [field]: `Must not exceed ${max} characters.` });
  return result || null;
}
function booleanValue(value: unknown, field: string, fallback?: boolean): boolean {
  if (value === undefined || value === null) {
    if (fallback !== undefined) return fallback;
    throw new FinanceValidationError({ [field]: "Required." });
  }
  if (typeof value !== "boolean") throw new FinanceValidationError({ [field]: "Must be true or false." });
  return value;
}
function enumValue<T extends string>(value: unknown, field: string, allowed: readonly T[], fallback?: T): T {
  if ((value === undefined || value === null || value === "") && fallback !== undefined) return fallback;
  const normalized = typeof value === "string" ? value.trim().toUpperCase() : "";
  if (!allowed.includes(normalized as T)) throw new FinanceValidationError({ [field]: `Must be ${allowed.join(", ")}.` });
  return normalized as T;
}
function dateValue(value: unknown, field: string): string | null {
  const result = optionalString(value, field, 10);
  if (result === null) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(result) || Number.isNaN(Date.parse(`${result}T00:00:00.000Z`))) {
    throw new FinanceValidationError({ [field]: "Must be a YYYY-MM-DD date." });
  }
  return result;
}
function metadata(value: unknown): Record<string, unknown> | null {
  if (value === undefined || value === null) return null;
  if (!isObject(value)) throw new FinanceValidationError({ metadata: "Must be an object or null." });
  return value;
}
function transactionTypes(value: unknown): ReasonCodeTransactionType[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) throw new FinanceValidationError({ allowedTransactionTypes: "Must be an array." });
  const result = [...new Set(value.map((item) => enumValue(item, "allowedTransactionTypes", TRANSACTION_TYPES)))];
  return result;
}
function positiveInteger(value: unknown, field: string): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) throw new FinanceValidationError({ [field]: "Must be a positive integer." });
  return parsed;
}

export function validateCreateReasonCodeDto(value: unknown): CreateReasonCodeDto {
  if (!isObject(value)) throw new FinanceValidationError({ body: "Must be an object." });
  const effectiveFrom = dateValue(value.effectiveFrom, "effectiveFrom");
  const effectiveTo = dateValue(value.effectiveTo, "effectiveTo");
  if (effectiveFrom && effectiveTo && effectiveTo < effectiveFrom) throw new FinanceValidationError({ effectiveTo: "Must be on or after effectiveFrom." });
  return {
    code: requiredString(value.code, "code", 80),
    name: requiredString(value.name, "name", 160),
    description: optionalString(value.description, "description", 500),
    category: enumValue(value.category, "category", CATEGORIES),
    allowedTransactionTypes: transactionTypes(value.allowedTransactionTypes),
    remarksRequired: booleanValue(value.remarksRequired, "remarksRequired", false),
    approvalRequired: booleanValue(value.approvalRequired, "approvalRequired", false),
    supportingDocumentRequired: booleanValue(value.supportingDocumentRequired, "supportingDocumentRequired", false),
    accountingImpact: booleanValue(value.accountingImpact, "accountingImpact", false),
    effectiveFrom,
    effectiveTo,
    metadata: metadata(value.metadata),
  };
}

export function validateUpdateReasonCodeDto(value: unknown): UpdateReasonCodeDto {
  if (!isObject(value)) throw new FinanceValidationError({ body: "Must be an object." });
  const result: UpdateReasonCodeDto = { expectedVersion: positiveInteger(value.expectedVersion, "expectedVersion") };
  if ("code" in value) result.code = requiredString(value.code, "code", 80);
  if ("name" in value) result.name = requiredString(value.name, "name", 160);
  if ("description" in value) result.description = optionalString(value.description, "description", 500);
  if ("category" in value) result.category = enumValue(value.category, "category", CATEGORIES);
  if ("allowedTransactionTypes" in value) result.allowedTransactionTypes = transactionTypes(value.allowedTransactionTypes);
  if ("remarksRequired" in value) result.remarksRequired = booleanValue(value.remarksRequired, "remarksRequired");
  if ("approvalRequired" in value) result.approvalRequired = booleanValue(value.approvalRequired, "approvalRequired");
  if ("supportingDocumentRequired" in value) result.supportingDocumentRequired = booleanValue(value.supportingDocumentRequired, "supportingDocumentRequired");
  if ("accountingImpact" in value) result.accountingImpact = booleanValue(value.accountingImpact, "accountingImpact");
  if ("effectiveFrom" in value) result.effectiveFrom = dateValue(value.effectiveFrom, "effectiveFrom");
  if ("effectiveTo" in value) result.effectiveTo = dateValue(value.effectiveTo, "effectiveTo");
  if ("metadata" in value) result.metadata = metadata(value.metadata);
  if ("status" in value) result.status = enumValue(value.status, "status", STATUSES);
  if (result.effectiveFrom && result.effectiveTo && result.effectiveTo < result.effectiveFrom) throw new FinanceValidationError({ effectiveTo: "Must be on or after effectiveFrom." });
  return result;
}
