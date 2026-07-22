import type {
  CreateAddressDto,
  UpdateAddressDto,
} from "../dto/address.dto";

import type {
  AddressOwnerType,
  AddressStatus,
  AddressType,
} from "../entities/address.entity";

const ownerTypes: AddressOwnerType[] = [
  "PARTY",
  "EMPLOYEE",
  "MEMBER",
  "WAREHOUSE",
  "PROJECT",
  "BANK",
  "ASSET",
  "OTHER",
];

const addressTypes: AddressType[] = [
  "REGISTERED_OFFICE",
  "CORPORATE_OFFICE",
  "HEAD_OFFICE",
  "BRANCH",
  "FACTORY",
  "PLANT",
  "WAREHOUSE",
  "SHOP",
  "PRINCIPAL_PLACE_OF_BUSINESS",
  "PLACE_OF_BUSINESS",
  "BILLING",
  "SHIPPING",
  "COMMUNICATION",
  "RESIDENTIAL",
  "TEMPORARY",
  "SITE",
  "OTHER",
];

const statuses: AddressStatus[] = [
  "ACTIVE",
  "INACTIVE",
  "ARCHIVED",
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

function optionalNumber(value: unknown): number | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;

  const numberValue = Number(value);

  if (!Number.isFinite(numberValue)) {
    throw new Error("Invalid number value.");
  }

  return numberValue;
}

function optionalBoolean(value: unknown): boolean | undefined {
  if (value === undefined) return undefined;
  return Boolean(value);
}

export function validateCreateAddressDto(input: unknown): CreateAddressDto {
  if (!input || typeof input !== "object") {
    throw new Error("Invalid request.");
  }

  const dto = input as Record<string, unknown>;

  const ownerType = requireString(dto.ownerType, "Owner Type").toUpperCase();

  if (!ownerTypes.includes(ownerType as AddressOwnerType)) {
    throw new Error("Invalid Owner Type.");
  }

  const addressType = requireString(dto.addressType, "Address Type").toUpperCase();

  if (!addressTypes.includes(addressType as AddressType)) {
    throw new Error("Invalid Address Type.");
  }

  const status =
    dto.status === undefined
      ? "ACTIVE"
      : requireString(dto.status, "Status").toUpperCase();

  if (!statuses.includes(status as AddressStatus)) {
    throw new Error("Invalid Address Status.");
  }

  return {
    ownerType: ownerType as AddressOwnerType,
    ownerId: requireString(dto.ownerId, "Owner ID"),

    addressType: addressType as AddressType,

    line1: requireString(dto.line1, "Address Line 1"),
    line2: optionalString(dto.line2) ?? null,
    landmark: optionalString(dto.landmark) ?? null,

    locality: optionalString(dto.locality) ?? null,
    city: optionalString(dto.city) ?? null,
    district: optionalString(dto.district) ?? null,
    state: optionalString(dto.state) ?? null,

    postalCode: optionalString(dto.postalCode) ?? null,

    countryCode: requireString(dto.countryCode, "Country Code").toUpperCase(),

    latitude: optionalNumber(dto.latitude) ?? null,
    longitude: optionalNumber(dto.longitude) ?? null,

    isDefault: optionalBoolean(dto.isDefault) ?? false,

    status: status as AddressStatus,
  };
}

export function validateUpdateAddressDto(input: unknown): UpdateAddressDto {
  if (!input || typeof input !== "object") {
    throw new Error("Invalid request.");
  }

  const dto = input as Record<string, unknown>;

  const result: UpdateAddressDto = {};

  if (dto.addressType !== undefined) {
    const addressType = requireString(
      dto.addressType,
      "Address Type",
    ).toUpperCase();

    if (!addressTypes.includes(addressType as AddressType)) {
      throw new Error("Invalid Address Type.");
    }

    result.addressType = addressType as AddressType;
  }

  if (dto.line1 !== undefined) {
    result.line1 = requireString(dto.line1, "Address Line 1");
  }

  if (dto.line2 !== undefined) result.line2 = optionalString(dto.line2) ?? null;
  if (dto.landmark !== undefined) result.landmark = optionalString(dto.landmark) ?? null;
  if (dto.locality !== undefined) result.locality = optionalString(dto.locality) ?? null;
  if (dto.city !== undefined) result.city = optionalString(dto.city) ?? null;
  if (dto.district !== undefined) result.district = optionalString(dto.district) ?? null;
  if (dto.state !== undefined) result.state = optionalString(dto.state) ?? null;
  if (dto.postalCode !== undefined) result.postalCode = optionalString(dto.postalCode) ?? null;

  if (dto.countryCode !== undefined) {
    result.countryCode = requireString(
      dto.countryCode,
      "Country Code",
    ).toUpperCase();
  }

  if (dto.latitude !== undefined) {
    result.latitude = optionalNumber(dto.latitude) ?? null;
  }

  if (dto.longitude !== undefined) {
    result.longitude = optionalNumber(dto.longitude) ?? null;
  }

  if (dto.isDefault !== undefined) {
    result.isDefault = optionalBoolean(dto.isDefault);
  }

  if (dto.status !== undefined) {
    const status = requireString(dto.status, "Status").toUpperCase();

    if (!statuses.includes(status as AddressStatus)) {
      throw new Error("Invalid Address Status.");
    }

    result.status = status as AddressStatus;
  }

  return result;
}