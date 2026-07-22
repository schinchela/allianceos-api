import type {
  CreateContactDto,
  UpdateContactDto,
} from "../dto/contact.dto";

import type {
  ContactOwnerType,
  ContactRoleCode,
  ContactStatus,
} from "../entities/contact.entity";

const ownerTypes: ContactOwnerType[] = [
  "PARTY",
  "EMPLOYEE",
  "MEMBER",
  "WAREHOUSE",
  "PROJECT",
  "BANK",
  "ASSET",
  "OTHER",
];

const statuses: ContactStatus[] = ["ACTIVE", "INACTIVE", "ARCHIVED"];

const roleCodes: ContactRoleCode[] = [
  "PRIMARY",
  "BILLING",
  "FINANCE",
  "PURCHASE",
  "SALES",
  "TECHNICAL",
  "LEGAL",
  "HR",
  "COMPLIANCE",
  "ADMINISTRATOR",
  "DIRECTOR",
  "AUTHORIZED_SIGNATORY",
  "GST",
  "TDS",
  "PAYROLL",
  "BANKING",
  "PROJECT",
  "LOGISTICS",
  "WAREHOUSE",
  "QUALITY",
  "OTHER",
];

function requireString(value: unknown, field: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${field} is required.`);
  }

  return value.trim();
}

function optionalString(value: unknown): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value !== "string") return undefined;

  const trimmed = value.trim();
  return trimmed || null;
}

function optionalBoolean(value: unknown): boolean | undefined {
  if (value === undefined) return undefined;
  return Boolean(value);
}

function normalizeRoles(value: unknown): ContactRoleCode[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const roles = value
    .map((item) =>
      typeof item === "string" ? item.trim().toUpperCase() : "",
    )
    .filter(Boolean);

  const uniqueRoles = Array.from(new Set(roles));

  for (const role of uniqueRoles) {
    if (!roleCodes.includes(role as ContactRoleCode)) {
      throw new Error(`Invalid Contact Role: ${role}`);
    }
  }

  return uniqueRoles as ContactRoleCode[];
}

export function validateCreateContactDto(input: unknown): CreateContactDto {
  if (!input || typeof input !== "object") {
    throw new Error("Invalid request.");
  }

  const dto = input as Record<string, unknown>;

  const ownerType = requireString(dto.ownerType, "Owner Type").toUpperCase();

  if (!ownerTypes.includes(ownerType as ContactOwnerType)) {
    throw new Error("Invalid Owner Type.");
  }

  const status =
    dto.status === undefined
      ? "ACTIVE"
      : requireString(dto.status, "Status").toUpperCase();

  if (!statuses.includes(status as ContactStatus)) {
    throw new Error("Invalid Contact Status.");
  }

  const firstName = requireString(dto.firstName, "First Name");
  const lastName = requireString(dto.lastName, "Last Name");

  const displayName =
    optionalString(dto.displayName) ?? `${firstName} ${lastName}`.trim();

  return {
    ownerType: ownerType as ContactOwnerType,
    ownerId: requireString(dto.ownerId, "Owner ID"),

    contactCode: requireString(dto.contactCode, "Contact Code").toUpperCase(),

    salutation: optionalString(dto.salutation) ?? null,

    firstName,
    middleName: optionalString(dto.middleName) ?? null,
    lastName,

    displayName,

    designation: optionalString(dto.designation) ?? null,

    email: optionalString(dto.email) ?? null,
    mobile: optionalString(dto.mobile) ?? null,
    alternateMobile: optionalString(dto.alternateMobile) ?? null,

    officePhone: optionalString(dto.officePhone) ?? null,
    extensionNumber: optionalString(dto.extensionNumber) ?? null,

    preferredLanguage: optionalString(dto.preferredLanguage) ?? null,
    preferredContactMethod:
      optionalString(dto.preferredContactMethod) ?? null,

    isPrimary: optionalBoolean(dto.isPrimary) ?? false,

    status: status as ContactStatus,

    roles: normalizeRoles(dto.roles),
  };
}

export function validateUpdateContactDto(input: unknown): UpdateContactDto {
  if (!input || typeof input !== "object") {
    throw new Error("Invalid request.");
  }

  const dto = input as Record<string, unknown>;

  const result: UpdateContactDto = {};

  if (dto.salutation !== undefined) {
    result.salutation = optionalString(dto.salutation) ?? null;
  }

  if (dto.firstName !== undefined) {
    result.firstName = requireString(dto.firstName, "First Name");
  }

  if (dto.middleName !== undefined) {
    result.middleName = optionalString(dto.middleName) ?? null;
  }

  if (dto.lastName !== undefined) {
    result.lastName = requireString(dto.lastName, "Last Name");
  }

  if (dto.displayName !== undefined) {
    result.displayName = requireString(dto.displayName, "Display Name");
  }

  if (dto.designation !== undefined) {
    result.designation = optionalString(dto.designation) ?? null;
  }

  if (dto.email !== undefined) result.email = optionalString(dto.email) ?? null;
  if (dto.mobile !== undefined) result.mobile = optionalString(dto.mobile) ?? null;

  if (dto.alternateMobile !== undefined) {
    result.alternateMobile = optionalString(dto.alternateMobile) ?? null;
  }

  if (dto.officePhone !== undefined) {
    result.officePhone = optionalString(dto.officePhone) ?? null;
  }

  if (dto.extensionNumber !== undefined) {
    result.extensionNumber = optionalString(dto.extensionNumber) ?? null;
  }

  if (dto.preferredLanguage !== undefined) {
    result.preferredLanguage = optionalString(dto.preferredLanguage) ?? null;
  }

  if (dto.preferredContactMethod !== undefined) {
    result.preferredContactMethod =
      optionalString(dto.preferredContactMethod) ?? null;
  }

  if (dto.isPrimary !== undefined) {
    result.isPrimary = optionalBoolean(dto.isPrimary);
  }

  if (dto.status !== undefined) {
    const status = requireString(dto.status, "Status").toUpperCase();

    if (!statuses.includes(status as ContactStatus)) {
      throw new Error("Invalid Contact Status.");
    }

    result.status = status as ContactStatus;
  }

  if (dto.roles !== undefined) {
    result.roles = normalizeRoles(dto.roles);
  }

  return result;
}