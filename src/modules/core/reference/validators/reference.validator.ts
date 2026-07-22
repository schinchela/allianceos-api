import type {
  ReferenceFavoriteToggleRequest,
  ReferenceRecentRequest,
  ReferenceSearchRequest,
  ReferenceUsageRequest,
} from "../dto/reference.dto";

function requireString(
  value: unknown,
  field: string,
): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${field} is required.`);
  }

  return value.trim();
}

export function validateReferenceSearchRequest(
  input: unknown,
): ReferenceSearchRequest {
  if (!input || typeof input !== "object") {
    throw new Error("Invalid request.");
  }

  const dto = input as Record<string, unknown>;

  return {
    provider: requireString(dto.provider, "Provider"),
    query:
      typeof dto.query === "string"
        ? dto.query.trim()
        : "",
    limit:
      typeof dto.limit === "number"
        ? dto.limit
        : 20,
  };
}

export function validateReferenceRecentRequest(
  input: unknown,
): ReferenceRecentRequest {
  if (!input || typeof input !== "object") {
    throw new Error("Invalid request.");
  }

  const dto = input as Record<string, unknown>;

  return {
    provider: requireString(dto.provider, "Provider"),
  };
}

export function validateReferenceUsageRequest(
  input: unknown,
): ReferenceUsageRequest {
  if (!input || typeof input !== "object") {
    throw new Error("Invalid request.");
  }

  const dto = input as Record<string, unknown>;

  return {
    provider: requireString(dto.provider, "Provider"),

    referenceId: requireString(
      dto.referenceId,
      "Reference ID",
    ),

    title: requireString(
      dto.title,
      "Title",
    ),

    subtitle:
      typeof dto.subtitle === "string"
        ? dto.subtitle.trim()
        : null,

    badge:
      typeof dto.badge === "string"
        ? dto.badge.trim()
        : null,
  };
}

export function validateReferenceFavoriteToggleRequest(
  input: unknown,
): ReferenceFavoriteToggleRequest {
  if (!input || typeof input !== "object") {
    throw new Error("Invalid request.");
  }

  const dto = input as Record<string, unknown>;

  return {
    provider: requireString(dto.provider, "Provider"),

    referenceId: requireString(
      dto.referenceId,
      "Reference ID",
    ),

    title: requireString(
      dto.title,
      "Title",
    ),

    subtitle:
      typeof dto.subtitle === "string"
        ? dto.subtitle.trim()
        : null,

    badge:
      typeof dto.badge === "string"
        ? dto.badge.trim()
        : null,
  };
}