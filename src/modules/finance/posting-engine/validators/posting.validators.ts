import type {
  PostingSourceEngine,
  PostingSourceType,
} from "../entities/posting.types";

export class PostingValidationError extends Error {
  constructor(public readonly details: Record<string, string>) {
    super("Posting validation failed.");
  }
}

function asRecord(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new PostingValidationError({
      body: "Request body must be an object.",
    });
  }

  return input as Record<string, unknown>;
}

function requiredString(body: Record<string, unknown>, key: string): string {
  const value = body[key];

  if (typeof value !== "string" || value.trim().length === 0) {
    throw new PostingValidationError({
      [key]: `${key} is required.`,
    });
  }

  return value.trim();
}

function optionalString(
  body: Record<string, unknown>,
  key: string,
): string | null {
  const value = body[key];

  if (value === undefined || value === null || value === "") return null;

  if (typeof value !== "string") {
    throw new PostingValidationError({
      [key]: `${key} must be a string.`,
    });
  }

  return value.trim();
}

function optionalNumber(body: Record<string, unknown>, key: string): number {
  const value = body[key];

  if (value === undefined || value === null || value === "") return 0;

  const numberValue = Number(value);

  if (!Number.isFinite(numberValue)) {
    throw new PostingValidationError({
      [key]: `${key} must be a number.`,
    });
  }

  return numberValue;
}

function optionalArray(body: Record<string, unknown>, key: string): unknown[] {
  const value = body[key];

  if (value === undefined || value === null) return [];

  if (!Array.isArray(value)) {
    throw new PostingValidationError({
      [key]: `${key} must be an array.`,
    });
  }

  return value;
}

export function validateCreatePostingRequestDto(input: unknown) {
  const body = asRecord(input);

  return {
    organizationId: requiredString(body, "organizationId"),
    sourceEngine: requiredString(body, "sourceEngine") as PostingSourceEngine,
    sourceType: requiredString(body, "sourceType") as PostingSourceType,
    sourceId: requiredString(body, "sourceId"),
    postingDate: requiredString(body, "postingDate"),
    financialYearId: requiredString(body, "financialYearId"),
    accountingPeriodId: optionalString(body, "accountingPeriodId"),
    referenceNumber: optionalString(body, "referenceNumber"),
    narration: optionalString(body, "narration"),
    lines: optionalArray(body, "lines").map((line, index) => {
      const row = asRecord(line);

      return {
        accountId: requiredString(row, "accountId"),
        partyId: optionalString(row, "partyId"),
        debit: optionalNumber(row, "debit"),
        credit: optionalNumber(row, "credit"),
        lineNarration: optionalString(row, "lineNarration"),
        sourceLineId: optionalString(row, "sourceLineId"),
        sequenceNumber: Number(row.sequenceNumber || (index + 1) * 10),
      };
    }),
  };
}

export function validateAddPostingLineDto(input: unknown) {
  const body = asRecord(input);

  return {
    accountId: requiredString(body, "accountId"),
    partyId: optionalString(body, "partyId"),
    debit: optionalNumber(body, "debit"),
    credit: optionalNumber(body, "credit"),
    lineNarration: optionalString(body, "lineNarration"),
    sourceLineId: optionalString(body, "sourceLineId"),
    sequenceNumber: Number(body.sequenceNumber || 10),
  };
}

export function validateUpdatePostingLineDto(input: unknown) {
  const body = asRecord(input);

  return {
    partyId: optionalString(body, "partyId"),
    debit: optionalNumber(body, "debit"),
    credit: optionalNumber(body, "credit"),
    lineNarration: optionalString(body, "lineNarration"),
    sourceLineId: optionalString(body, "sourceLineId"),
    sequenceNumber: Number(body.sequenceNumber || 10),
  };
}

export function validateReversePostingDto(input: unknown) {
  const body = asRecord(input);

  return {
    reversalReason: requiredString(body, "reversalReason"),
  };
}