import type {
  IndiaClassificationColumnMapping,
  IndiaClassificationSourceParseIssue,
} from "./indiaClassificationSourceAdapter.types";

export const defaultIndiaClassificationColumnMapping:
  IndiaClassificationColumnMapping = {
    code: "code",
    description: "description",
    shortDescription: "shortDescription",
    parentCode: "parentCode",
    hierarchyLevel: "hierarchyLevel",
    sectionCode: "sectionCode",
    chapterCode: "chapterCode",
    headingCode: "headingCode",
    subheadingCode: "subheadingCode",
    tariffItemCode: "tariffItemCode",
    unitOfQuantityCode: "unitOfQuantityCode",
    keywords: "keywords",
    sourceSerialNumber: "sourceSerialNumber",
    sourceNote: "sourceNote",
    effectiveFrom: "effectiveFrom",
    effectiveTo: "effectiveTo",
    active: "active",
  };

export function cleanSourceValue(
  value: unknown,
): string | null {
  if (
    value === null ||
    value === undefined
  ) {
    return null;
  }

  const cleaned = String(value)
    .replace(/^\uFEFF/, "")
    .trim();

  return cleaned.length > 0
    ? cleaned
    : null;
}

export function parseSourceBoolean(
  value: unknown,
  fallback = true,
): boolean {
  const cleaned = cleanSourceValue(
    value,
  )?.toLowerCase();

  if (!cleaned) {
    return fallback;
  }

  if (
    [
      "true",
      "1",
      "yes",
      "y",
      "active",
      "enabled",
    ].includes(cleaned)
  ) {
    return true;
  }

  if (
    [
      "false",
      "0",
      "no",
      "n",
      "inactive",
      "disabled",
      "withdrawn",
    ].includes(cleaned)
  ) {
    return false;
  }

  return fallback;
}

export function parseKeywordList(
  value: unknown,
): string[] {
  const cleaned = cleanSourceValue(value);

  if (!cleaned) {
    return [];
  }

  return Array.from(
    new Set(
      cleaned
        .split(/[|;,]/g)
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  );
}

export function mergeColumnMapping(
  mapping:
    | IndiaClassificationColumnMapping
    | undefined,
): IndiaClassificationColumnMapping {
  return {
    ...defaultIndiaClassificationColumnMapping,
    ...(mapping ?? {}),
  };
}

export function requiredColumnIssues(
  headers: string[],
  mapping: IndiaClassificationColumnMapping,
): IndiaClassificationSourceParseIssue[] {
  const normalizedHeaders = new Set(
    headers.map((header) =>
      header.trim().toLowerCase(),
    ),
  );

  const issues:
    IndiaClassificationSourceParseIssue[] =
      [];

  for (const field of [
    "code",
    "description",
  ] as const) {
    const sourceColumn = mapping[field];

    if (
      !normalizedHeaders.has(
        sourceColumn.trim().toLowerCase(),
      )
    ) {
      issues.push({
        severity: "ERROR",
        code: "SOURCE_COLUMN_MISSING",
        message:
          `Required source column '${sourceColumn}' was not found.`,
        field,
      });
    }
  }

  return issues;
}

export function lookupMappedValue(
  row: Record<string, unknown>,
  sourceColumn: string | undefined,
): unknown {
  if (!sourceColumn) {
    return undefined;
  }

  const exact = row[sourceColumn];

  if (exact !== undefined) {
    return exact;
  }

  const desired =
    sourceColumn.trim().toLowerCase();

  const matchingKey = Object.keys(row).find(
    (key) =>
      key.trim().toLowerCase() ===
      desired,
  );

  return matchingKey
    ? row[matchingKey]
    : undefined;
}
