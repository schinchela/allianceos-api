import type {
  IndiaGstRateColumnMapping,
  IndiaGstRateSourceParseIssue,
} from "./indiaGstRateSourceAdapter.types";

export const defaultIndiaGstRateColumnMapping:
  IndiaGstRateColumnMapping = {
    classificationSystem:
      "classificationSystem",
    classificationCode:
      "classificationCode",
    classificationId:
      "classificationId",
    matchScope: "matchScope",
    rateEntryType: "rateEntryType",
    taxability: "taxability",
    totalGstRate: "totalGstRate",
    cgstRate: "cgstRate",
    sgstRate: "sgstRate",
    igstRate: "igstRate",
    utgstRate: "utgstRate",
    cessRate: "cessRate",
    cessAmount: "cessAmount",
    cessUnitCode: "cessUnitCode",
    cessCalculationBasis:
      "cessCalculationBasis",
    reverseChargeApplicable:
      "reverseChargeApplicable",
    reverseChargeCategory:
      "reverseChargeCategory",
    inputTaxCreditAllowed:
      "inputTaxCreditAllowed",
    scheduleCode: "scheduleCode",
    scheduleName: "scheduleName",
    notificationNumber:
      "notificationNumber",
    notificationDate:
      "notificationDate",
    notificationSerialNumber:
      "notificationSerialNumber",
    notificationEntryDescription:
      "notificationEntryDescription",
    conditionExpressionJson:
      "conditionExpressionJson",
    requiredConditionsJson:
      "requiredConditionsJson",
    excludedConditionsJson:
      "excludedConditionsJson",
    explanation: "explanation",
    effectiveFrom: "effectiveFrom",
    effectiveTo: "effectiveTo",
    sourceNote: "sourceNote",
  };

export function mergeRateColumnMapping(
  mapping:
    | IndiaGstRateColumnMapping
    | undefined,
): IndiaGstRateColumnMapping {
  return {
    ...defaultIndiaGstRateColumnMapping,
    ...(mapping ?? {}),
  };
}

export function cleanRateSourceValue(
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

export function lookupRateMappedValue(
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

export function parseRateBoolean(
  value: unknown,
  fallback:
    | boolean
    | null = null,
): boolean | null {
  const cleaned =
    cleanRateSourceValue(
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
      "applicable",
      "allowed",
      "active",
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
      "not applicable",
      "not allowed",
      "inactive",
    ].includes(cleaned)
  ) {
    return false;
  }

  return fallback;
}

export function parseRateNumber(
  value: unknown,
): number | null {
  const cleaned = cleanRateSourceValue(
    value,
  );

  if (!cleaned) {
    return null;
  }

  const normalized = cleaned
    .replace(/%/g, "")
    .replace(/,/g, "")
    .trim();

  const numeric = Number(normalized);

  return Number.isFinite(numeric)
    ? numeric
    : null;
}

export function parseRateJsonObject(
  value: unknown,
): Record<string, unknown> | null {
  const cleaned = cleanRateSourceValue(
    value,
  );

  if (!cleaned) {
    return null;
  }

  try {
    const parsed = JSON.parse(cleaned);

    return parsed &&
      typeof parsed === "object" &&
      !Array.isArray(parsed)
      ? (parsed as Record<
          string,
          unknown
        >)
      : null;
  } catch {
    return null;
  }
}

export function requiredRateColumnIssues(
  headers: string[],
  mapping: IndiaGstRateColumnMapping,
): IndiaGstRateSourceParseIssue[] {
  const normalizedHeaders = new Set(
    headers.map((header) =>
      header.trim().toLowerCase(),
    ),
  );

  const issues:
    IndiaGstRateSourceParseIssue[] =
      [];

  for (const field of [
    "classificationSystem",
    "classificationCode",
    "notificationNumber",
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
