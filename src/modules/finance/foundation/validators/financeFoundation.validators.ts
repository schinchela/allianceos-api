import type { UpdateFinanceSettingsDto } from "../dto/financeSettings.dto";
import type {
  CreateFinanceOrganizationDto,
  UpdateFinanceOrganizationDto,
} from "../dto/financeOrganization.dto";
import type { BootstrapFinanceTenantDto, UpdateFinanceTenantDto } from "../dto/financeTenant.dto";
import type {
  FinanceRecordStatus,
  FinanceTenantStatus,
  FinanceTenantType,
} from "../types/financeFoundation.types";

export class FinanceValidationError extends Error {
  public readonly details: Record<string, string>;

  constructor(details: Record<string, string>) {
    super("Validation failed");
    this.name = "FinanceValidationError";
    this.details = details;
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function throwIfErrors(errors: Record<string, string>): void {
  if (Object.keys(errors).length > 0) {
    throw new FinanceValidationError(errors);
  }
}

function optionalString(
  value: unknown,
  field: string,
  errors: Record<string, string>,
): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;

  if (typeof value !== "string") {
    errors[field] = "Must be a string.";
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

function requiredString(value: unknown, field: string, errors: Record<string, string>): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    errors[field] = "Required.";
    return "";
  }

  return value.trim();
}

function optionalBoolean(
  value: unknown,
  field: string,
  errors: Record<string, string>,
): boolean | undefined {
  if (value === undefined) return undefined;

  if (typeof value !== "boolean") {
    errors[field] = "Must be a boolean.";
    return undefined;
  }

  return value;
}

function optionalInteger(
  value: unknown,
  field: string,
  errors: Record<string, string>,
  min: number,
  max: number,
): number | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;

  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) {
    errors[field] = `Must be an integer between ${min} and ${max}.`;
    return undefined;
  }

  return value;
}

function optionalCurrency(
  value: unknown,
  field: string,
  errors: Record<string, string>,
): string | null | undefined {
  const parsed = optionalString(value, field, errors);
  if (parsed === undefined || parsed === null) return parsed;

  const normalized = parsed.toUpperCase();
  if (!/^[A-Z]{3}$/.test(normalized)) {
    errors[field] = "Must be a valid 3-letter currency code.";
    return undefined;
  }

  return normalized;
}

function optionalCountryCode(
  value: unknown,
  field: string,
  errors: Record<string, string>,
): string | null | undefined {
  const parsed = optionalString(value, field, errors);
  if (parsed === undefined || parsed === null) return parsed;

  const normalized = parsed.toUpperCase();
  if (!/^[A-Z]{2}$/.test(normalized)) {
    errors[field] = "Must be a valid 2-letter country code.";
    return undefined;
  }

  return normalized;
}

function optionalFinanceTenantStatus(
  value: unknown,
  field: string,
  errors: Record<string, string>,
): FinanceTenantStatus | undefined {
  if (value === undefined) return undefined;

  if (value !== "ACTIVE" && value !== "SUSPENDED") {
    errors[field] = "Must be ACTIVE or SUSPENDED.";
    return undefined;
  }

  return value;
}

function optionalFinanceRecordStatus(
  value: unknown,
  field: string,
  errors: Record<string, string>,
): FinanceRecordStatus | undefined {
  if (value === undefined) return undefined;

  if (value !== "ACTIVE" && value !== "INACTIVE") {
    errors[field] = "Must be ACTIVE or INACTIVE.";
    return undefined;
  }

  return value;
}

function optionalFinanceTenantType(
  value: unknown,
  field: string,
  errors: Record<string, string>,
): FinanceTenantType | undefined {
  if (value === undefined) return undefined;

  if (
    value !== "ASSOCIATION" &&
    value !== "COMPANY" &&
    value !== "PROFESSIONAL_BODY" &&
    value !== "OTHER"
  ) {
    errors[field] = "Must be ASSOCIATION, COMPANY, PROFESSIONAL_BODY, or OTHER.";
    return undefined;
  }

  return value;
}

export function validateBootstrapFinanceTenantDto(input: unknown): BootstrapFinanceTenantDto {
  const errors: Record<string, string> = {};

  if (!isObject(input)) {
    throw new FinanceValidationError({ body: "Request body must be an object." });
  }

  const dto: BootstrapFinanceTenantDto = {
    tenantType: optionalFinanceTenantType(input.tenantType, "tenantType", errors),
    displayName: optionalString(input.displayName, "displayName", errors),
    legalName: optionalString(input.legalName, "legalName", errors),
    sourceAssociationId: optionalString(input.sourceAssociationId, "sourceAssociationId", errors),
    status: optionalFinanceTenantStatus(input.status, "status", errors),
  };

  throwIfErrors(errors);
  return dto;
}

export function validateUpdateFinanceTenantDto(input: unknown): UpdateFinanceTenantDto {
  const errors: Record<string, string> = {};

  if (!isObject(input)) {
    throw new FinanceValidationError({ body: "Request body must be an object." });
  }

  const dto: UpdateFinanceTenantDto = {
    displayName:
      input.displayName === undefined
        ? undefined
        : requiredString(input.displayName, "displayName", errors),
    legalName: optionalString(input.legalName, "legalName", errors),
    status: optionalFinanceTenantStatus(input.status, "status", errors),
  };

  throwIfErrors(errors);
  return dto;
}

export function validateCreateFinanceOrganizationDto(
  input: unknown,
): CreateFinanceOrganizationDto {
  const errors: Record<string, string> = {};

  if (!isObject(input)) {
    throw new FinanceValidationError({ body: "Request body must be an object." });
  }

  const dto: CreateFinanceOrganizationDto = {
    organizationCode: optionalString(input.organizationCode, "organizationCode", errors),
    organizationName: requiredString(input.organizationName, "organizationName", errors),
    legalName: optionalString(input.legalName, "legalName", errors),
    registrationNumber: optionalString(input.registrationNumber, "registrationNumber", errors),
    taxRegistrationNumber: optionalString(
      input.taxRegistrationNumber,
      "taxRegistrationNumber",
      errors,
    ),
    countryCode: optionalCountryCode(input.countryCode, "countryCode", errors),
    baseCurrency: optionalCurrency(input.baseCurrency, "baseCurrency", errors),
    currencySymbol: optionalString(input.currencySymbol, "currencySymbol", errors),
    phone: optionalString(input.phone, "phone", errors),
    email: optionalString(input.email, "email", errors),
    website: optionalString(input.website, "website", errors),
    addressLine1: optionalString(input.addressLine1, "addressLine1", errors),
    addressLine2: optionalString(input.addressLine2, "addressLine2", errors),
    city: optionalString(input.city, "city", errors),
    state: optionalString(input.state, "state", errors),
    postalCode: optionalString(input.postalCode, "postalCode", errors),
    isPrimary: optionalBoolean(input.isPrimary, "isPrimary", errors),
  };

  throwIfErrors(errors);
  return dto;
}

export function validateUpdateFinanceOrganizationDto(
  input: unknown,
): UpdateFinanceOrganizationDto {
  const errors: Record<string, string> = {};

  if (!isObject(input)) {
    throw new FinanceValidationError({ body: "Request body must be an object." });
  }

  const dto: UpdateFinanceOrganizationDto = {
    organizationCode: optionalString(input.organizationCode, "organizationCode", errors),
    organizationName:
      input.organizationName === undefined
        ? undefined
        : requiredString(input.organizationName, "organizationName", errors),
    legalName: optionalString(input.legalName, "legalName", errors),
    registrationNumber: optionalString(input.registrationNumber, "registrationNumber", errors),
    taxRegistrationNumber: optionalString(
      input.taxRegistrationNumber,
      "taxRegistrationNumber",
      errors,
    ),
    countryCode: optionalCountryCode(input.countryCode, "countryCode", errors),
    baseCurrency: optionalCurrency(input.baseCurrency, "baseCurrency", errors),
    currencySymbol: optionalString(input.currencySymbol, "currencySymbol", errors),
    phone: optionalString(input.phone, "phone", errors),
    email: optionalString(input.email, "email", errors),
    website: optionalString(input.website, "website", errors),
    addressLine1: optionalString(input.addressLine1, "addressLine1", errors),
    addressLine2: optionalString(input.addressLine2, "addressLine2", errors),
    city: optionalString(input.city, "city", errors),
    state: optionalString(input.state, "state", errors),
    postalCode: optionalString(input.postalCode, "postalCode", errors),
    isPrimary: optionalBoolean(input.isPrimary, "isPrimary", errors),
    status: optionalFinanceRecordStatus(input.status, "status", errors),
  };

  throwIfErrors(errors);
  return dto;
}

export function validateUpdateFinanceSettingsDto(input: unknown): UpdateFinanceSettingsDto {
  const errors: Record<string, string> = {};

  if (!isObject(input)) {
    throw new FinanceValidationError({ body: "Request body must be an object." });
  }

  const dto: UpdateFinanceSettingsDto = {
    baseCurrency: optionalCurrency(input.baseCurrency, "baseCurrency", errors),
    currencySymbol: optionalString(input.currencySymbol, "currencySymbol", errors),
    countryCode: optionalCountryCode(input.countryCode, "countryCode", errors),
    timezone: optionalString(input.timezone, "timezone", errors),
    locale: optionalString(input.locale, "locale", errors),
    dateFormat: optionalString(input.dateFormat, "dateFormat", errors),
    accountingStandard: optionalString(input.accountingStandard, "accountingStandard", errors),
    decimalPrecision: optionalInteger(input.decimalPrecision, "decimalPrecision", errors, 0, 6),
    financialYearStartMonth: optionalInteger(
      input.financialYearStartMonth,
      "financialYearStartMonth",
      errors,
      1,
      12,
    ),
    financialYearStartDay: optionalInteger(
      input.financialYearStartDay,
      "financialYearStartDay",
      errors,
      1,
      31,
    ),
    defaultNumberLength: optionalInteger(
      input.defaultNumberLength,
      "defaultNumberLength",
      errors,
      1,
      20,
    ),
    voucherNumberResetPolicy: optionalString(
      input.voucherNumberResetPolicy,
      "voucherNumberResetPolicy",
      errors,
    ),
    allowNegativeCash: optionalBoolean(input.allowNegativeCash, "allowNegativeCash", errors),
    allowManualVoucherNumber: optionalBoolean(
      input.allowManualVoucherNumber,
      "allowManualVoucherNumber",
      errors,
    ),
    requireApprovalBeforePosting: optionalBoolean(
      input.requireApprovalBeforePosting,
      "requireApprovalBeforePosting",
      errors,
    ),
    status: optionalFinanceRecordStatus(input.status, "status", errors),
  };

  throwIfErrors(errors);
  return dto;
}