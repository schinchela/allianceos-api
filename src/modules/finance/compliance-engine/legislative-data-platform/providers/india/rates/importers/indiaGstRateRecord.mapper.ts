import type {
  IndiaGstRateSourceRecord,
} from "../indiaGstRateDataset.types";

import type {
  IndiaGstRateColumnMapping,
  IndiaGstRateSourceParseIssue,
} from "./indiaGstRateSourceAdapter.types";

import {
  cleanRateSourceValue,
  lookupRateMappedValue,
  parseRateBoolean,
  parseRateJsonObject,
  parseRateNumber,
} from "./indiaGstRateSourceAdapter.utils";

export interface IndiaGstRateRecordMapResult {
  record:
    | IndiaGstRateSourceRecord
    | null;
  issues: IndiaGstRateSourceParseIssue[];
}

function normalizeClassificationSystem(
  value: string | null,
): "HSN" | "SAC" | null {
  if (!value) {
    return null;
  }

  const normalized = value
    .trim()
    .toUpperCase();

  if (
    normalized === "HSN" ||
    normalized === "GOODS"
  ) {
    return "HSN";
  }

  if (
    normalized === "SAC" ||
    normalized === "SERVICES" ||
    normalized === "SERVICE"
  ) {
    return "SAC";
  }

  return null;
}

function deriveTaxability(
  value: string | null,
  totalRate: number,
):
  | "TAXABLE"
  | "NIL_RATED"
  | "EXEMPT"
  | "NON_TAXABLE"
  | "ZERO_RATED"
  | "OUTSIDE_SCOPE" {
  const normalized = value
    ?.trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_");

  if (
    normalized === "NIL" ||
    normalized === "NIL_RATED"
  ) {
    return "NIL_RATED";
  }

  if (normalized === "EXEMPT") {
    return "EXEMPT";
  }

  if (
    normalized === "NON_TAXABLE" ||
    normalized === "NON_TAX"
  ) {
    return "NON_TAXABLE";
  }

  if (
    normalized === "ZERO_RATED" ||
    normalized === "ZERO"
  ) {
    return "ZERO_RATED";
  }

  if (
    normalized === "OUTSIDE_SCOPE"
  ) {
    return "OUTSIDE_SCOPE";
  }

  if (normalized === "TAXABLE") {
    return "TAXABLE";
  }

  return totalRate > 0
    ? "TAXABLE"
    : "NIL_RATED";
}

function deriveRateEntryType(
  value: string | null,
  taxability:
    | "TAXABLE"
    | "NIL_RATED"
    | "EXEMPT"
    | "NON_TAXABLE"
    | "ZERO_RATED"
    | "OUTSIDE_SCOPE",
  totalRate: number,
):
  | "STANDARD"
  | "CONCESSIONAL"
  | "NIL_RATED"
  | "EXEMPT"
  | "NON_TAXABLE"
  | "ZERO_RATED"
  | "SPECIAL"
  | "CESS_ONLY" {
  const normalized = value
    ?.trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_");

  const accepted = [
    "STANDARD",
    "CONCESSIONAL",
    "NIL_RATED",
    "EXEMPT",
    "NON_TAXABLE",
    "ZERO_RATED",
    "SPECIAL",
    "CESS_ONLY",
  ] as const;

  if (
    normalized &&
    accepted.includes(
      normalized as typeof accepted[number],
    )
  ) {
    return normalized as typeof accepted[number];
  }

  if (taxability === "NIL_RATED") {
    return "NIL_RATED";
  }

  if (taxability === "EXEMPT") {
    return "EXEMPT";
  }

  if (taxability === "NON_TAXABLE") {
    return "NON_TAXABLE";
  }

  if (taxability === "ZERO_RATED") {
    return "ZERO_RATED";
  }

  return totalRate > 0
    ? "STANDARD"
    : "NIL_RATED";
}

export function mapIndiaGstRateSourceRecord(
  row: Record<string, unknown>,
  rowNumber: number,
  mapping: IndiaGstRateColumnMapping,
): IndiaGstRateRecordMapResult {
  const issues:
    IndiaGstRateSourceParseIssue[] =
      [];

  const system =
    normalizeClassificationSystem(
      cleanRateSourceValue(
        lookupRateMappedValue(
          row,
          mapping.classificationSystem,
        ),
      ),
    );

  const classificationCode =
    cleanRateSourceValue(
      lookupRateMappedValue(
        row,
        mapping.classificationCode,
      ),
    );

  const notificationNumber =
    cleanRateSourceValue(
      lookupRateMappedValue(
        row,
        mapping.notificationNumber,
      ),
    );

  if (!system) {
    issues.push({
      severity: "ERROR",
      code: "CLASSIFICATION_SYSTEM_INVALID",
      message:
        "Classification system must resolve to HSN or SAC.",
      rowNumber,
      field: "classificationSystem",
    });
  }

  if (!classificationCode) {
    issues.push({
      severity: "ERROR",
      code: "CLASSIFICATION_CODE_REQUIRED",
      message:
        "Classification code is required.",
      rowNumber,
      field: "classificationCode",
    });
  }

  if (!notificationNumber) {
    issues.push({
      severity: "ERROR",
      code: "NOTIFICATION_NUMBER_REQUIRED",
      message:
        "Notification number is required.",
      rowNumber,
      field: "notificationNumber",
    });
  }

  if (
    !system ||
    !classificationCode ||
    !notificationNumber
  ) {
    return {
      record: null,
      issues,
    };
  }

  const totalGstRate =
    parseRateNumber(
      lookupRateMappedValue(
        row,
        mapping.totalGstRate,
      ),
    ) ?? 0;

  const taxability = deriveTaxability(
    cleanRateSourceValue(
      lookupRateMappedValue(
        row,
        mapping.taxability,
      ),
    ),
    totalGstRate,
  );

  return {
    record: {
      classificationSystem: system,
      classificationCode,
      classificationId:
        cleanRateSourceValue(
          lookupRateMappedValue(
            row,
            mapping.classificationId,
          ),
        ),
      matchScope:
        (cleanRateSourceValue(
          lookupRateMappedValue(
            row,
            mapping.matchScope,
          ),
        )?.toUpperCase() as
          | IndiaGstRateSourceRecord["matchScope"]
          | undefined) ?? undefined,
      rateEntryType:
        deriveRateEntryType(
          cleanRateSourceValue(
            lookupRateMappedValue(
              row,
              mapping.rateEntryType,
            ),
          ),
          taxability,
          totalGstRate,
        ),
      taxability,
      totalGstRate,
      cgstRate:
        parseRateNumber(
          lookupRateMappedValue(
            row,
            mapping.cgstRate,
          ),
        ) ?? 0,
      sgstRate:
        parseRateNumber(
          lookupRateMappedValue(
            row,
            mapping.sgstRate,
          ),
        ) ?? 0,
      igstRate:
        parseRateNumber(
          lookupRateMappedValue(
            row,
            mapping.igstRate,
          ),
        ) ?? 0,
      utgstRate:
        parseRateNumber(
          lookupRateMappedValue(
            row,
            mapping.utgstRate,
          ),
        ) ?? 0,
      cessRate:
        parseRateNumber(
          lookupRateMappedValue(
            row,
            mapping.cessRate,
          ),
        ),
      cessAmount:
        parseRateNumber(
          lookupRateMappedValue(
            row,
            mapping.cessAmount,
          ),
        ),
      cessUnitCode:
        cleanRateSourceValue(
          lookupRateMappedValue(
            row,
            mapping.cessUnitCode,
          ),
        ),
      cessCalculationBasis:
        (cleanRateSourceValue(
          lookupRateMappedValue(
            row,
            mapping.cessCalculationBasis,
          ),
        )?.toUpperCase() as
          | IndiaGstRateSourceRecord["cessCalculationBasis"]
          | undefined) ?? null,
      reverseChargeApplicable:
        parseRateBoolean(
          lookupRateMappedValue(
            row,
            mapping.reverseChargeApplicable,
          ),
          false,
        ) ?? false,
      reverseChargeCategory:
        cleanRateSourceValue(
          lookupRateMappedValue(
            row,
            mapping.reverseChargeCategory,
          ),
        ),
      inputTaxCreditAllowed:
        parseRateBoolean(
          lookupRateMappedValue(
            row,
            mapping.inputTaxCreditAllowed,
          ),
          null,
        ),
      scheduleCode:
        cleanRateSourceValue(
          lookupRateMappedValue(
            row,
            mapping.scheduleCode,
          ),
        ),
      scheduleName:
        cleanRateSourceValue(
          lookupRateMappedValue(
            row,
            mapping.scheduleName,
          ),
        ),
      notificationNumber,
      notificationDate:
        cleanRateSourceValue(
          lookupRateMappedValue(
            row,
            mapping.notificationDate,
          ),
        ),
      notificationSerialNumber:
        cleanRateSourceValue(
          lookupRateMappedValue(
            row,
            mapping.notificationSerialNumber,
          ),
        ),
      notificationEntryDescription:
        cleanRateSourceValue(
          lookupRateMappedValue(
            row,
            mapping.notificationEntryDescription,
          ),
        ),
      conditionExpression:
        parseRateJsonObject(
          lookupRateMappedValue(
            row,
            mapping.conditionExpressionJson,
          ),
        ),
      requiredConditions:
        parseRateJsonObject(
          lookupRateMappedValue(
            row,
            mapping.requiredConditionsJson,
          ),
        ),
      excludedConditions:
        parseRateJsonObject(
          lookupRateMappedValue(
            row,
            mapping.excludedConditionsJson,
          ),
        ),
      explanation:
        cleanRateSourceValue(
          lookupRateMappedValue(
            row,
            mapping.explanation,
          ),
        ),
      effectiveFrom:
        cleanRateSourceValue(
          lookupRateMappedValue(
            row,
            mapping.effectiveFrom,
          ),
        ),
      effectiveTo:
        cleanRateSourceValue(
          lookupRateMappedValue(
            row,
            mapping.effectiveTo,
          ),
        ),
      sourceNote:
        cleanRateSourceValue(
          lookupRateMappedValue(
            row,
            mapping.sourceNote,
          ),
        ),
      metadata: {
        sourceRowNumber: rowNumber,
      },
    },
    issues,
  };
}
