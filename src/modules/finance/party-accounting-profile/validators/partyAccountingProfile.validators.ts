import { FinanceValidationError } from "../../shared/exceptions/FinanceValidationError";
import type {
  CreatePartyAccountingProfileDto,
  UpdatePartyAccountingProfileDto,
} from "../dto/partyAccountingProfile.dto";
import type {
  PartyAccountingProfileStatus,
  PartySettlementPreference,
} from "../types/partyAccountingProfile.types";

function objectValue(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new FinanceValidationError({ body: "Request body must be an object." });
  }
  return value as Record<string, unknown>;
}

function requiredString(value: unknown, field: string, maxLength = 200): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new FinanceValidationError({ [field]: "Required." });
  }
  const result = value.trim();
  if (result.length > maxLength) {
    throw new FinanceValidationError({ [field]: `Must not exceed ${maxLength} characters.` });
  }
  return result;
}

function optionalString(value: unknown, field: string, maxLength = 200): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  if (typeof value !== "string") {
    throw new FinanceValidationError({ [field]: "Must be a string or null." });
  }
  const result = value.trim();
  if (!result) return null;
  if (result.length > maxLength) {
    throw new FinanceValidationError({ [field]: `Must not exceed ${maxLength} characters.` });
  }
  return result;
}

function optionalBoolean(value: unknown, field: string): boolean | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "boolean") {
    throw new FinanceValidationError({ [field]: "Must be true or false." });
  }
  return value;
}

function optionalNumber(value: unknown, field: string): number | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new FinanceValidationError({ [field]: "Must be a non-negative finite number." });
  }
  return value;
}

function optionalInteger(value: unknown, field: string): number | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    throw new FinanceValidationError({ [field]: "Must be a non-negative integer." });
  }
  return value;
}

function currency(value: unknown, required: boolean): string | undefined {
  if (value === undefined && !required) return undefined;
  const result = requiredString(value, "defaultCurrency", 3).toUpperCase();
  if (!/^[A-Z]{3}$/.test(result)) {
    throw new FinanceValidationError({ defaultCurrency: "Must be a 3-letter currency code." });
  }
  return result;
}

function settlementPreference(value: unknown): PartySettlementPreference | undefined {
  if (value === undefined) return undefined;
  if (
    value !== "AUTO" &&
    value !== "MANUAL" &&
    value !== "OLDEST_DUE" &&
    value !== "EXPLICIT_ALLOCATION"
  ) {
    throw new FinanceValidationError({
      settlementPreference:
        "Must be AUTO, MANUAL, OLDEST_DUE, or EXPLICIT_ALLOCATION.",
    });
  }
  return value;
}

function status(value: unknown): PartyAccountingProfileStatus | undefined {
  if (value === undefined) return undefined;
  if (value !== "ACTIVE" && value !== "INACTIVE") {
    throw new FinanceValidationError({ status: "Must be ACTIVE or INACTIVE." });
  }
  return value;
}

function metadata(value: unknown): Record<string, unknown> | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value !== "object" || Array.isArray(value)) {
    throw new FinanceValidationError({ complianceMetadata: "Must be an object or null." });
  }
  return value as Record<string, unknown>;
}

export function validateCreatePartyAccountingProfileDto(
  input: unknown,
): CreatePartyAccountingProfileDto {
  const value = objectValue(input);
  return {
    partyId: requiredString(value.partyId, "partyId"),
    receivableControlAccountId: optionalString(value.receivableControlAccountId, "receivableControlAccountId"),
    payableControlAccountId: optionalString(value.payableControlAccountId, "payableControlAccountId"),
    advanceReceivedAccountId: optionalString(value.advanceReceivedAccountId, "advanceReceivedAccountId"),
    advancePaidAccountId: optionalString(value.advancePaidAccountId, "advancePaidAccountId"),
    depositAccountId: optionalString(value.depositAccountId, "depositAccountId"),
    retentionReceivableAccountId: optionalString(value.retentionReceivableAccountId, "retentionReceivableAccountId"),
    retentionPayableAccountId: optionalString(value.retentionPayableAccountId, "retentionPayableAccountId"),
    defaultCurrency: currency(value.defaultCurrency ?? "INR", true),
    paymentTermsCode: optionalString(value.paymentTermsCode, "paymentTermsCode", 80),
    creditLimit: optionalNumber(
  value.creditLimit,
  "creditLimit",
),
creditDays: optionalInteger(
  value.creditDays,
  "creditDays",
),
    settlementPreference: settlementPreference(value.settlementPreference),
    withholdingApplicable: optionalBoolean(value.withholdingApplicable, "withholdingApplicable"),
    taxApplicable: optionalBoolean(value.taxApplicable, "taxApplicable"),
    complianceMetadata: metadata(value.complianceMetadata),
  };
}

export function validateUpdatePartyAccountingProfileDto(
  input: unknown,
): UpdatePartyAccountingProfileDto {
  const value = objectValue(input);
  if (!Number.isInteger(value.expectedVersion) || Number(value.expectedVersion) < 1) {
    throw new FinanceValidationError({ expectedVersion: "Must be a positive integer." });
  }
  return {
    receivableControlAccountId: optionalString(value.receivableControlAccountId, "receivableControlAccountId"),
    payableControlAccountId: optionalString(value.payableControlAccountId, "payableControlAccountId"),
    advanceReceivedAccountId: optionalString(value.advanceReceivedAccountId, "advanceReceivedAccountId"),
    advancePaidAccountId: optionalString(value.advancePaidAccountId, "advancePaidAccountId"),
    depositAccountId: optionalString(value.depositAccountId, "depositAccountId"),
    retentionReceivableAccountId: optionalString(value.retentionReceivableAccountId, "retentionReceivableAccountId"),
    retentionPayableAccountId: optionalString(value.retentionPayableAccountId, "retentionPayableAccountId"),
    defaultCurrency: currency(value.defaultCurrency, false),
    paymentTermsCode: optionalString(value.paymentTermsCode, "paymentTermsCode", 80),
    creditLimit: optionalNumber(
  value.creditLimit,
  "creditLimit",
),
creditDays: optionalInteger(
  value.creditDays,
  "creditDays",
),
    settlementPreference: settlementPreference(value.settlementPreference),
    withholdingApplicable: optionalBoolean(value.withholdingApplicable, "withholdingApplicable"),
    taxApplicable: optionalBoolean(value.taxApplicable, "taxApplicable"),
    complianceMetadata: metadata(value.complianceMetadata),
    status: status(value.status),
    expectedVersion: Number(value.expectedVersion),
  };
}
