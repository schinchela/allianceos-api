import {
  ValidationError,
} from "../../shared/http/httpError";

export const CORE_OWNER_TYPES = [
  "ASSOCIATION",
  "PARTY",
  "COMPANY",
  "BRANCH",
  "EMPLOYEE",
  "MEMBER",
  "CUSTOMER",
  "VENDOR",
  "PROJECT",
  "WAREHOUSE",
  "ASSET",
] as const;

export type CoreOwnerType =
  (typeof CORE_OWNER_TYPES)[number];

export type InputRecord =
  Record<string, unknown>;

export function isInputRecord(
  value: unknown,
): value is InputRecord {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

export async function readJsonObject(
  request: {
    json: () => Promise<unknown>;
  },
): Promise<InputRecord> {
  let value: unknown;

  try {
    value =
      await request.json();
  } catch (error) {
    throw new ValidationError(
      "The request body must contain valid JSON.",
      {
        code:
          "INVALID_JSON_BODY",
        cause: error,
      },
    );
  }

  if (!isInputRecord(value)) {
    throw new ValidationError(
      "The request body must be a JSON object.",
      {
        code:
          "INVALID_REQUEST_BODY",
      },
    );
  }

  return value;
}

export function requiredString(
  value: unknown,
  field: string,
  label: string,
  maxLength = 300,
): string {
  if (
    typeof value !== "string" ||
    !value.trim()
  ) {
    throw new ValidationError(
      `${label} is required.`,
      {
        details: {
          field,
        },
      },
    );
  }

  const normalized =
    value.trim();

  if (
    normalized.length >
    maxLength
  ) {
    throw new ValidationError(
      `${label} must not exceed ${maxLength} characters.`,
      {
        details: {
          field,
        },
      },
    );
  }

  return normalized;
}

export function optionalString(
  value: unknown,
  field: string,
  label: string,
  maxLength = 300,
): string | null {
  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    return null;
  }

  if (
    typeof value !== "string"
  ) {
    throw new ValidationError(
      `${label} must be a string or null.`,
      {
        details: {
          field,
        },
      },
    );
  }

  const normalized =
    value.trim();

  if (!normalized) {
    return null;
  }

  if (
    normalized.length >
    maxLength
  ) {
    throw new ValidationError(
      `${label} must not exceed ${maxLength} characters.`,
      {
        details: {
          field,
        },
      },
    );
  }

  return normalized;
}

export function optionalBoolean(
  value: unknown,
  field: string,
  fallback = false,
): boolean {
  if (
    value === undefined ||
    value === null
  ) {
    return fallback;
  }

  if (
    typeof value !== "boolean"
  ) {
    throw new ValidationError(
      `${field} must be true or false.`,
      {
        details: {
          field,
        },
      },
    );
  }

  return value;
}

export function positiveInteger(
  value: unknown,
  field: string,
  label: string,
  fallback?: number,
): number {
  if (
    (
      value === undefined ||
      value === null ||
      value === ""
    ) &&
    fallback !== undefined
  ) {
    return fallback;
  }

  const parsed =
    typeof value === "number"
      ? value
      : Number(value);

  if (
    !Number.isInteger(parsed) ||
    parsed < 0
  ) {
    throw new ValidationError(
      `${label} must be a non-negative integer.`,
      {
        details: {
          field,
        },
      },
    );
  }

  return parsed;
}

export function enumValue<
  T extends string,
>(
  value: unknown,
  field: string,
  label: string,
  allowed: readonly T[],
  fallback?: T,
): T {
  if (
    (
      value === undefined ||
      value === null ||
      value === ""
    ) &&
    fallback !== undefined
  ) {
    return fallback;
  }

  const normalized =
    typeof value === "string"
      ? value
          .trim()
          .toUpperCase()
      : "";

  if (
    !allowed.includes(
      normalized as T,
    )
  ) {
    throw new ValidationError(
      `${label} must be one of: ${allowed.join(
        ", ",
      )}.`,
      {
        details: {
          field,
        },
      },
    );
  }

  return normalized as T;
}

export function ownerType(
  value: unknown,
): CoreOwnerType {
  return enumValue(
    value,
    "ownerType",
    "Owner type",
    CORE_OWNER_TYPES,
  );
}

export function ownerQuery(
  ownerTypeValue: unknown,
  ownerIdValue: unknown,
): {
  ownerType: CoreOwnerType;
  ownerId: string;
} {
  return {
    ownerType:
      ownerType(
        ownerTypeValue,
      ),

    ownerId:
      requiredString(
        ownerIdValue,
        "ownerId",
        "Owner ID",
        200,
      ),
  };
}

export function optionalDate(
  value: unknown,
  field: string,
  label: string,
): string | null {
  const normalized =
    optionalString(
      value,
      field,
      label,
      10,
    );

  if (!normalized) {
    return null;
  }

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(
      normalized,
    )
  ) {
    throw new ValidationError(
      `${label} must use YYYY-MM-DD format.`,
      {
        details: {
          field,
        },
      },
    );
  }

  const date =
    new Date(
      `${normalized}T00:00:00.000Z`,
    );

  if (
    Number.isNaN(
      date.getTime(),
    ) ||
    date
      .toISOString()
      .slice(0, 10) !==
      normalized
  ) {
    throw new ValidationError(
      `${label} must be a valid calendar date.`,
      {
        details: {
          field,
        },
      },
    );
  }

  return normalized;
}

export function optionalDateTime(
  value: unknown,
  field: string,
  label: string,
): string | null {
  const normalized =
    optionalString(
      value,
      field,
      label,
      40,
    );

  if (!normalized) {
    return null;
  }

  const date =
    new Date(normalized);

  if (
    Number.isNaN(
      date.getTime(),
    )
  ) {
    throw new ValidationError(
      `${label} must be a valid date and time.`,
      {
        details: {
          field,
        },
      },
    );
  }

  return date.toISOString();
}

export function validateDateOrder(
  start: string | null,
  end: string | null,
  endField: string,
  endLabel: string,
): void {
  if (
    start &&
    end &&
    end < start
  ) {
    throw new ValidationError(
      `${endLabel} cannot be earlier than the start date.`,
      {
        details: {
          field:
            endField,
        },
      },
    );
  }
}