import type {
  CreateNumberSeriesDto,
  UpdateNumberSeriesDto,
} from "../dto/numberSeries.dto";

import type {
  NumberSeriesResetPolicy,
  NumberSeriesStatus,
} from "../entities/numberSeries.entity";

const resetPolicies: readonly NumberSeriesResetPolicy[] = [
  "NEVER",
  "YEARLY",
  "FINANCIAL_YEAR",
  "MONTHLY",
];

const statuses: readonly NumberSeriesStatus[] = [
  "ACTIVE",
  "INACTIVE",
  "ARCHIVED",
];

function ensureObject(
  input: unknown,
): Record<string, unknown> {
  if (
    input === null ||
    typeof input !== "object" ||
    Array.isArray(input)
  ) {
    throw new Error("Invalid request body.");
  }

  return input as Record<string, unknown>;
}

function requiredString(
  value: unknown,
  field: string,
  maxLength?: number,
): string {
  if (typeof value !== "string") {
    throw new Error(`${field} is required.`);
  }

  const normalized = value.trim();

  if (!normalized) {
    throw new Error(`${field} is required.`);
  }

  if (
    maxLength !== undefined &&
    normalized.length > maxLength
  ) {
    throw new Error(
      `${field} cannot exceed ${maxLength} characters.`,
    );
  }

  return normalized;
}

function optionalString(
  value: unknown,
  field: string,
  maxLength?: number,
): string | null | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (value === null || value === "") {
    return null;
  }

  if (typeof value !== "string") {
    throw new Error(
      `${field} must be a string.`,
    );
  }

  const normalized = value.trim();

  if (!normalized) {
    return null;
  }

  if (
    maxLength !== undefined &&
    normalized.length > maxLength
  ) {
    throw new Error(
      `${field} cannot exceed ${maxLength} characters.`,
    );
  }

  return normalized;
}

function requiredBoolean(
  value: unknown,
  field: string,
): boolean {
  if (typeof value !== "boolean") {
    throw new Error(
      `${field} must be a boolean.`,
    );
  }

  return value;
}

function optionalBoolean(
  value: unknown,
  field: string,
): boolean | undefined {
  if (value === undefined) {
    return undefined;
  }

  return requiredBoolean(value, field);
}

function requiredInteger(
  value: unknown,
  field: string,
  options: {
    minimum?: number;
    maximum?: number;
  } = {},
): number {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    !Number.isInteger(value)
  ) {
    throw new Error(
      `${field} must be a whole number.`,
    );
  }

  if (
    options.minimum !== undefined &&
    value < options.minimum
  ) {
    throw new Error(
      `${field} must be at least ${options.minimum}.`,
    );
  }

  if (
    options.maximum !== undefined &&
    value > options.maximum
  ) {
    throw new Error(
      `${field} cannot exceed ${options.maximum}.`,
    );
  }

  return value;
}

function optionalInteger(
  value: unknown,
  field: string,
  options: {
    minimum?: number;
    maximum?: number;
  } = {},
): number | undefined {
  if (value === undefined) {
    return undefined;
  }

  return requiredInteger(
    value,
    field,
    options,
  );
}

function requiredEnum<TValue extends string>(
  value: unknown,
  field: string,
  allowedValues: readonly TValue[],
): TValue {
  if (typeof value !== "string") {
    throw new Error(`${field} is required.`);
  }

  const normalized =
    value.trim().toUpperCase();

  if (
    !allowedValues.includes(
      normalized as TValue,
    )
  ) {
    throw new Error(
      `Invalid ${field}. Allowed values: ${allowedValues.join(
        ", ",
      )}.`,
    );
  }

  return normalized as TValue;
}

function optionalEnum<TValue extends string>(
  value: unknown,
  field: string,
  allowedValues: readonly TValue[],
): TValue | undefined {
  if (value === undefined) {
    return undefined;
  }

  return requiredEnum(
    value,
    field,
    allowedValues,
  );
}

function normalizeCode(
  value: string,
  maxLength = 80,
): string {
  const normalized = value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9._-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, maxLength);

  if (!normalized) {
    throw new Error(
      "Series Code must contain at least one letter or number.",
    );
  }

  return normalized;
}

function validateCrossFieldRules(
  dto:
    | CreateNumberSeriesDto
    | UpdateNumberSeriesDto,
) {
  const startingNumber =
    dto.startingNumber;

  const currentNumber =
    dto.currentNumber;

  if (
    startingNumber !== undefined &&
    currentNumber !== undefined &&
    currentNumber < startingNumber
  ) {
    throw new Error(
      "Current Number cannot be less than Starting Number.",
    );
  }

  
}

export function validateCreateNumberSeriesDto(
  input: unknown,
): CreateNumberSeriesDto {
  const body = ensureObject(input);

  const startingNumber =
    optionalInteger(
      body.startingNumber,
      "Starting Number",
      {
        minimum: 0,
      },
    ) ?? 1;

  const currentNumber =
    optionalInteger(
      body.currentNumber,
      "Current Number",
      {
        minimum: 0,
      },
    ) ?? startingNumber;

  const resetPolicy =
    optionalEnum(
      body.resetPolicy,
      "Reset Policy",
      resetPolicies,
    ) ?? "FINANCIAL_YEAR";

  const financialYearId =
    optionalString(
      body.financialYearId,
      "Financial Year",
      120,
    ) ?? null;

  const dto: CreateNumberSeriesDto = {
    organizationId:
      requiredString(
        body.organizationId,
        "Organization",
        120,
      ),

    seriesCode:
      normalizeCode(
        requiredString(
          body.seriesCode,
          "Series Code",
          80,
        ),
      ),

    seriesName:
      requiredString(
        body.seriesName,
        "Series Name",
        160,
      ),

    documentType:
      normalizeCode(
        requiredString(
          body.documentType,
          "Document Type",
          80,
        ),
      ),

    prefix:
      optionalString(
        body.prefix,
        "Prefix",
        40,
      ) ?? null,

    suffix:
      optionalString(
        body.suffix,
        "Suffix",
        40,
      ) ?? null,

    separator:
      optionalString(
        body.separator,
        "Separator",
        10,
      ) ?? "-",

    startingNumber,
    currentNumber,

    incrementBy:
      optionalInteger(
        body.incrementBy,
        "Increment By",
        {
          minimum: 1,
          maximum: 1_000_000,
        },
      ) ?? 1,

    paddingLength:
      optionalInteger(
        body.paddingLength,
        "Padding Length",
        {
          minimum: 1,
          maximum: 20,
        },
      ) ?? 6,

    resetPolicy,
    financialYearId,

    allowManualOverride:
      optionalBoolean(
        body.allowManualOverride,
        "Allow Manual Override",
      ) ?? false,

    isDefault:
      optionalBoolean(
        body.isDefault,
        "Is Default",
      ) ?? false,

    isSystem:
      optionalBoolean(
        body.isSystem,
        "Is System",
      ) ?? false,

    status:
      optionalEnum(
        body.status,
        "Status",
        statuses,
      ) ?? "ACTIVE",

    sequenceNumber:
      optionalInteger(
        body.sequenceNumber,
        "Sequence Number",
        {
          minimum: 0,
        },
      ) ?? 0,
  };

  validateCrossFieldRules(dto);

  return dto;
}

export function validateUpdateNumberSeriesDto(
  input: unknown,
): UpdateNumberSeriesDto {
  const body = ensureObject(input);

  const dto: UpdateNumberSeriesDto = {};

  if (body.seriesCode !== undefined) {
    dto.seriesCode =
      normalizeCode(
        requiredString(
          body.seriesCode,
          "Series Code",
          80,
        ),
      );
  }

  if (body.seriesName !== undefined) {
    dto.seriesName =
      requiredString(
        body.seriesName,
        "Series Name",
        160,
      );
  }

  if (
    body.documentType !== undefined
  ) {
    dto.documentType =
      normalizeCode(
        requiredString(
          body.documentType,
          "Document Type",
          80,
        ),
      );
  }

  if (body.prefix !== undefined) {
    dto.prefix =
      optionalString(
        body.prefix,
        "Prefix",
        40,
      ) ?? null;
  }

  if (body.suffix !== undefined) {
    dto.suffix =
      optionalString(
        body.suffix,
        "Suffix",
        40,
      ) ?? null;
  }

  if (body.separator !== undefined) {
    dto.separator =
      optionalString(
        body.separator,
        "Separator",
        10,
      ) ?? "";
  }

  if (
    body.startingNumber !== undefined
  ) {
    dto.startingNumber =
      requiredInteger(
        body.startingNumber,
        "Starting Number",
        {
          minimum: 0,
        },
      );
  }

  if (
    body.currentNumber !== undefined
  ) {
    dto.currentNumber =
      requiredInteger(
        body.currentNumber,
        "Current Number",
        {
          minimum: 0,
        },
      );
  }

  if (body.incrementBy !== undefined) {
    dto.incrementBy =
      requiredInteger(
        body.incrementBy,
        "Increment By",
        {
          minimum: 1,
          maximum: 1_000_000,
        },
      );
  }

  if (
    body.paddingLength !== undefined
  ) {
    dto.paddingLength =
      requiredInteger(
        body.paddingLength,
        "Padding Length",
        {
          minimum: 1,
          maximum: 20,
        },
      );
  }

  if (body.resetPolicy !== undefined) {
    dto.resetPolicy =
      requiredEnum(
        body.resetPolicy,
        "Reset Policy",
        resetPolicies,
      );
  }

  if (
    body.financialYearId !== undefined
  ) {
    dto.financialYearId =
      optionalString(
        body.financialYearId,
        "Financial Year",
        120,
      ) ?? null;
  }

  if (
    body.allowManualOverride !==
    undefined
  ) {
    dto.allowManualOverride =
      requiredBoolean(
        body.allowManualOverride,
        "Allow Manual Override",
      );
  }

  if (body.isDefault !== undefined) {
    dto.isDefault =
      requiredBoolean(
        body.isDefault,
        "Is Default",
      );
  }

  if (body.isSystem !== undefined) {
    dto.isSystem =
      requiredBoolean(
        body.isSystem,
        "Is System",
      );
  }

  if (body.status !== undefined) {
    dto.status =
      requiredEnum(
        body.status,
        "Status",
        statuses,
      );
  }

  if (
    body.sequenceNumber !== undefined
  ) {
    dto.sequenceNumber =
      requiredInteger(
        body.sequenceNumber,
        "Sequence Number",
        {
          minimum: 0,
        },
      );
  }

  if (
    Object.keys(dto).length === 0
  ) {
    throw new Error(
      "At least one Number Series field must be provided.",
    );
  }

  validateCrossFieldRules(dto);

  return dto;
}