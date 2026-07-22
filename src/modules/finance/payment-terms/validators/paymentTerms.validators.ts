import { FinanceValidationError } from "../../shared/exceptions/FinanceValidationError";
import type { CreatePaymentTermDto, UpdatePaymentTermDto } from "../dto/paymentTerms.dto";
import type { PaymentTermApplicability, PaymentTermDueBasis, PaymentTermStatus } from "../types/paymentTerms.types";

type JsonObject = Record<string, unknown>;
const isObject = (value: unknown): value is JsonObject => typeof value === "object" && value !== null && !Array.isArray(value);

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
function nonNegativeInteger(value: unknown, field: string, fallback?: number): number {
  if ((value === undefined || value === null || value === "") && fallback !== undefined) return fallback;
  const result = Number(value);
  if (!Number.isInteger(result) || result < 0) throw new FinanceValidationError({ [field]: "Must be a non-negative integer." });
  return result;
}
function percent(value: unknown, field: string, fallback?: number): number {
  if ((value === undefined || value === null || value === "") && fallback !== undefined) return fallback;
  const result = Number(value);
  if (!Number.isFinite(result) || result < 0 || result > 100) throw new FinanceValidationError({ [field]: "Must be between 0 and 100." });
  return result;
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
  const result = typeof value === "string" ? value.trim().toUpperCase() : "";
  if (!allowed.includes(result as T)) throw new FinanceValidationError({ [field]: `Must be ${allowed.join(", ")}.` });
  return result as T;
}
function metadata(value: unknown): Record<string, unknown> | null {
  if (value === undefined || value === null) return null;
  if (!isObject(value)) throw new FinanceValidationError({ installmentMetadata: "Must be an object or null." });
  return value;
}

const DUE: readonly PaymentTermDueBasis[] = ["INVOICE_DATE", "END_OF_MONTH"];
const APPLICABILITY: readonly PaymentTermApplicability[] = ["CUSTOMER", "VENDOR", "BOTH"];
const STATUS: readonly PaymentTermStatus[] = ["ACTIVE", "INACTIVE"];

export function validateCreatePaymentTermDto(value: unknown): CreatePaymentTermDto {
  if (!isObject(value)) throw new FinanceValidationError({ body: "Request body must be a JSON object." });
  const installmentEnabled = booleanValue(value.installmentEnabled, "installmentEnabled", false);
  return {
    code: requiredString(value.code, "code", 80),
    name: requiredString(value.name, "name", 160),
    description: optionalString(value.description, "description", 500),
    dueBasis: enumValue(value.dueBasis, "dueBasis", DUE, "INVOICE_DATE"),
    creditDays: nonNegativeInteger(value.creditDays, "creditDays", 0),
    graceDays: nonNegativeInteger(value.graceDays, "graceDays", 0),
    earlyDiscountPercent: percent(value.earlyDiscountPercent, "earlyDiscountPercent", 0),
    earlyDiscountDays: nonNegativeInteger(value.earlyDiscountDays, "earlyDiscountDays", 0),
    applicability: enumValue(value.applicability, "applicability", APPLICABILITY, "BOTH"),
    installmentEnabled,
    installmentMetadata: installmentEnabled ? metadata(value.installmentMetadata) : null,
  };
}

export function validateUpdatePaymentTermDto(value: unknown): UpdatePaymentTermDto {
  if (!isObject(value)) throw new FinanceValidationError({ body: "Request body must be a JSON object." });
  const expectedVersion = nonNegativeInteger(value.expectedVersion, "expectedVersion");
  if (expectedVersion < 1) throw new FinanceValidationError({ expectedVersion: "Must be a positive integer." });
  const result: UpdatePaymentTermDto = { expectedVersion };
  if (value.code !== undefined) result.code = requiredString(value.code, "code", 80);
  if (value.name !== undefined) result.name = requiredString(value.name, "name", 160);
  if (value.description !== undefined) result.description = optionalString(value.description, "description", 500);
  if (value.dueBasis !== undefined) result.dueBasis = enumValue(value.dueBasis, "dueBasis", DUE);
  if (value.creditDays !== undefined) result.creditDays = nonNegativeInteger(value.creditDays, "creditDays");
  if (value.graceDays !== undefined) result.graceDays = nonNegativeInteger(value.graceDays, "graceDays");
  if (value.earlyDiscountPercent !== undefined) result.earlyDiscountPercent = percent(value.earlyDiscountPercent, "earlyDiscountPercent");
  if (value.earlyDiscountDays !== undefined) result.earlyDiscountDays = nonNegativeInteger(value.earlyDiscountDays, "earlyDiscountDays");
  if (value.applicability !== undefined) result.applicability = enumValue(value.applicability, "applicability", APPLICABILITY);
  if (value.installmentEnabled !== undefined) result.installmentEnabled = booleanValue(value.installmentEnabled, "installmentEnabled");
  if (value.installmentMetadata !== undefined) result.installmentMetadata = metadata(value.installmentMetadata);
  if (value.status !== undefined) result.status = enumValue(value.status, "status", STATUS);
  return result;
}
