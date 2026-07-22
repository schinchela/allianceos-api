import {
  ValidationError,
} from "../../../shared/http/httpError";

import type {
  CreatePartyDto,
  PartyListQueryDto,
  UpdatePartyDto,
} from "../dto/party.dto";

import {
  PARTY_KINDS,
  PARTY_LIST_SORT_DIRECTIONS,
  PARTY_LIST_SORT_FIELDS,
  PARTY_STATUSES,
  type PartyKind,
  type PartyListSortDirection,
  type PartyListSortField,
  type PartyStatus,
} from "../entities/party.entity";

const PARTY_CODE_MAX_LENGTH = 80;
const DISPLAY_NAME_MAX_LENGTH = 200;
const LEGAL_NAME_MAX_LENGTH = 300;

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 25;
const MAX_PAGE_SIZE = 100;

const PARTY_CODE_PATTERN =
  /^[A-Z0-9][A-Z0-9._/-]*$/;

type InputRecord =
  Record<string, unknown>;

function isInputRecord(
  input: unknown,
): input is InputRecord {
  return (
    typeof input === "object" &&
    input !== null &&
    !Array.isArray(input)
  );
}

function throwValidation(
  message: string,
  field?: string,
): never {
  throw new ValidationError(
    message,
    {
      details: field
        ? {
            field,
          }
        : undefined,
    },
  );
}

function requireObject(
  input: unknown,
): InputRecord {
  if (!isInputRecord(input)) {
    throwValidation(
      "The request body must be a JSON object.",
    );
  }

  return input;
}

function requireString(
  value: unknown,
  field: string,
  label: string,
  maxLength: number,
): string {
  if (typeof value !== "string") {
    throwValidation(
      `${label} is required.`,
      field,
    );
  }

  const normalized = value.trim();

  if (!normalized) {
    throwValidation(
      `${label} is required.`,
      field,
    );
  }

  if (
    normalized.length > maxLength
  ) {
    throwValidation(
      `${label} must not exceed ${maxLength} characters.`,
      field,
    );
  }

  return normalized;
}

function optionalNullableString(
  value: unknown,
  field: string,
  label: string,
  maxLength: number,
): string | null | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (value === null) {
    return null;
  }

  if (typeof value !== "string") {
    throwValidation(
      `${label} must be a string or null.`,
      field,
    );
  }

  const normalized = value.trim();

  if (!normalized) {
    return null;
  }

  if (
    normalized.length > maxLength
  ) {
    throwValidation(
      `${label} must not exceed ${maxLength} characters.`,
      field,
    );
  }

  return normalized;
}

function normalizePartyCode(
  value: unknown,
): string {
  const normalized = requireString(
    value,
    "partyCode",
    "Party code",
    PARTY_CODE_MAX_LENGTH,
  )
    .toUpperCase()
    .replace(/\s+/g, "_");

  if (
    !PARTY_CODE_PATTERN.test(
      normalized,
    )
  ) {
    throwValidation(
      "Party code must begin with a letter or number and may contain only letters, numbers, dots, underscores, hyphens or slashes.",
      "partyCode",
    );
  }

  return normalized;
}

function parsePartyKind(
  value: unknown,
  options: {
    required: boolean;
    defaultValue?: PartyKind;
  },
): PartyKind | undefined {
  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    if (options.required) {
      if (options.defaultValue) {
        return options.defaultValue;
      }

      throwValidation(
        "Party kind is required.",
        "partyKind",
      );
    }

    return undefined;
  }

  if (
    typeof value !== "string" ||
    !PARTY_KINDS.includes(
      value as PartyKind,
    )
  ) {
    throwValidation(
      `Party kind must be one of: ${PARTY_KINDS.join(
        ", ",
      )}.`,
      "partyKind",
    );
  }

  return value as PartyKind;
}

function parsePartyStatus(
  value: unknown,
  options: {
    required: boolean;
    defaultValue?: PartyStatus;
    allowArchived: boolean;
  },
): PartyStatus | undefined {
  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    if (options.required) {
      if (options.defaultValue) {
        return options.defaultValue;
      }

      throwValidation(
        "Party status is required.",
        "status",
      );
    }

    return undefined;
  }

  if (
    typeof value !== "string" ||
    !PARTY_STATUSES.includes(
      value as PartyStatus,
    )
  ) {
    throwValidation(
      `Party status must be one of: ${PARTY_STATUSES.join(
        ", ",
      )}.`,
      "status",
    );
  }

  const status =
    value as PartyStatus;

  if (
    status === "ARCHIVED" &&
    !options.allowArchived
  ) {
    throwValidation(
      "A party cannot be created with Archived status.",
      "status",
    );
  }

  return status;
}

function parsePositiveInteger(
  value: unknown,
  field: string,
  label: string,
): number {
  const parsed =
    typeof value === "number"
      ? value
      : typeof value === "string" &&
          value.trim()
        ? Number(value)
        : Number.NaN;

  if (
    !Number.isInteger(parsed) ||
    parsed <= 0
  ) {
    throwValidation(
      `${label} must be a positive whole number.`,
      field,
    );
  }

  return parsed;
}

function parseQueryInteger(
  value: string | undefined,
  options: {
    field: string;
    label: string;
    defaultValue: number;
    minimum: number;
    maximum?: number;
  },
): number {
  if (
    value === undefined ||
    value.trim() === ""
  ) {
    return options.defaultValue;
  }

  const parsed = Number(value);

  if (
    !Number.isInteger(parsed) ||
    parsed < options.minimum ||
    (options.maximum !== undefined &&
      parsed > options.maximum)
  ) {
    const maximumText =
      options.maximum !== undefined
        ? ` and not greater than ${options.maximum}`
        : "";

    throwValidation(
      `${options.label} must be a whole number of at least ${options.minimum}${maximumText}.`,
      options.field,
    );
  }

  return parsed;
}

function parseCsvEnumValues<T extends string>(
  value: string | undefined,
  options: {
    field: string;
    label: string;
    allowedValues: readonly T[];
  },
): T[] {
  if (
    value === undefined ||
    value.trim() === ""
  ) {
    return [];
  }

  const values = [
    ...new Set(
      value
        .split(",")
        .map((item) =>
          item.trim().toUpperCase(),
        )
        .filter(Boolean),
    ),
  ];

  const invalidValues = values.filter(
    (item) =>
      !options.allowedValues.includes(
        item as T,
      ),
  );

  if (invalidValues.length > 0) {
    throwValidation(
      `${options.label} contains invalid values: ${invalidValues.join(
        ", ",
      )}. Allowed values are: ${options.allowedValues.join(
        ", ",
      )}.`,
      options.field,
    );
  }

  return values as T[];
}

export function validateCreatePartyDto(
  input: unknown,
): CreatePartyDto {
  const dto = requireObject(input);

  const partyKind =
    parsePartyKind(dto.partyKind, {
      required: true,
      defaultValue: "ORGANIZATION",
    }) ?? "ORGANIZATION";

  const status =
    parsePartyStatus(dto.status, {
      required: true,
      defaultValue: "ACTIVE",
      allowArchived: false,
    }) ?? "ACTIVE";

  return {
    partyCode: normalizePartyCode(
      dto.partyCode,
    ),

    displayName: requireString(
      dto.displayName,
      "displayName",
      "Display name",
      DISPLAY_NAME_MAX_LENGTH,
    ),

    legalName:
      optionalNullableString(
        dto.legalName,
        "legalName",
        "Legal name",
        LEGAL_NAME_MAX_LENGTH,
      ) ?? null,

    partyKind,

    status:
      status as Exclude<
        PartyStatus,
        "ARCHIVED"
      >,
  };
}

export function validateUpdatePartyDto(
  input: unknown,
): UpdatePartyDto {
  const dto = requireObject(input);

  const version =
    parsePositiveInteger(
      dto.version,
      "version",
      "Version",
    );

  const result: UpdatePartyDto = {
    version,
  };

  if (dto.partyCode !== undefined) {
    result.partyCode =
      normalizePartyCode(
        dto.partyCode,
      );
  }

  if (
    dto.displayName !== undefined
  ) {
    result.displayName =
      requireString(
        dto.displayName,
        "displayName",
        "Display name",
        DISPLAY_NAME_MAX_LENGTH,
      );
  }

  if (dto.legalName !== undefined) {
    result.legalName =
      optionalNullableString(
        dto.legalName,
        "legalName",
        "Legal name",
        LEGAL_NAME_MAX_LENGTH,
      ) ?? null;
  }

  if (dto.partyKind !== undefined) {
    result.partyKind =
      parsePartyKind(
        dto.partyKind,
        {
          required: true,
        },
      );
  }

  if (dto.status !== undefined) {
    result.status =
      parsePartyStatus(dto.status, {
        required: true,
        allowArchived: true,
      });
  }

  const changedFields =
    Object.keys(result).filter(
      (key) => key !== "version",
    );

  if (changedFields.length === 0) {
    throwValidation(
      "At least one Party field must be supplied for update.",
    );
  }

  return result;
}

export function validatePartyListQuery(
  query: {
    search?: string;
    status?: string;
    statuses?: string;
    partyKind?: string;
    partyKinds?: string;
    sortBy?: string;
    sortDirection?: string;
    page?: string;
    pageSize?: string;
  },
): PartyListQueryDto {
  const searchValue =
    query.search?.trim() ?? "";

  if (searchValue.length > 200) {
    throwValidation(
      "Search text must not exceed 200 characters.",
      "search",
    );
  }

  const statuses =
    parseCsvEnumValues(
      query.status ??
        query.statuses,
      {
        field: "status",
        label: "Party status filter",
        allowedValues:
          PARTY_STATUSES,
      },
    );

  const partyKinds =
    parseCsvEnumValues(
      query.partyKind ??
        query.partyKinds,
      {
        field: "partyKind",
        label: "Party kind filter",
        allowedValues:
          PARTY_KINDS,
      },
    );

  const rawSortBy =
    query.sortBy
      ?.trim()
      .toUpperCase() ??
    "DISPLAY_NAME";

  if (
    !PARTY_LIST_SORT_FIELDS.includes(
      rawSortBy as PartyListSortField,
    )
  ) {
    throwValidation(
      `Sort field must be one of: ${PARTY_LIST_SORT_FIELDS.join(
        ", ",
      )}.`,
      "sortBy",
    );
  }

  const rawSortDirection =
    query.sortDirection
      ?.trim()
      .toUpperCase() ??
    "ASC";

  if (
    !PARTY_LIST_SORT_DIRECTIONS.includes(
      rawSortDirection as PartyListSortDirection,
    )
  ) {
    throwValidation(
      `Sort direction must be one of: ${PARTY_LIST_SORT_DIRECTIONS.join(
        ", ",
      )}.`,
      "sortDirection",
    );
  }

  return {
    search:
      searchValue || null,

    statuses,
    partyKinds,

    sortBy:
      rawSortBy as PartyListSortField,

    sortDirection:
      rawSortDirection as PartyListSortDirection,

    page: parseQueryInteger(
      query.page,
      {
        field: "page",
        label: "Page",
        defaultValue: DEFAULT_PAGE,
        minimum: 1,
      },
    ),

    pageSize: parseQueryInteger(
      query.pageSize,
      {
        field: "pageSize",
        label: "Page size",
        defaultValue:
          DEFAULT_PAGE_SIZE,
        minimum: 1,
        maximum:
          MAX_PAGE_SIZE,
      },
    ),
  };
}