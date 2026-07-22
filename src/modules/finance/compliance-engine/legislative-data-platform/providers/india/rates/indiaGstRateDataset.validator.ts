import {
  normalizeRateClassificationCode,
  validateRateComponents,
  validateRatePercentage,
} from "../../../rates";

import type {
  IndiaGstRateDataset,
  IndiaGstRateSourceRecord,
  IndiaGstRateValidationIssue,
  IndiaGstRateValidationResult,
} from "./indiaGstRateDataset.types";

const CLASSIFICATION_SYSTEMS = new Set([
  "HSN",
  "SAC",
]);

const RATE_ENTRY_TYPES = new Set([
  "STANDARD",
  "CONCESSIONAL",
  "NIL_RATED",
  "EXEMPT",
  "NON_TAXABLE",
  "ZERO_RATED",
  "SPECIAL",
  "CESS_ONLY",
]);

const TAXABILITIES = new Set([
  "TAXABLE",
  "NIL_RATED",
  "EXEMPT",
  "NON_TAXABLE",
  "ZERO_RATED",
  "OUTSIDE_SCOPE",
]);

const MATCH_SCOPES = new Set([
  "EXACT",
  "PREFIX",
  "CHAPTER",
  "HEADING",
  "SUBHEADING",
  "TARIFF_ITEM",
  "GROUP",
  "CLASS",
  "CODE",
]);

const CESS_BASES = new Set([
  "PERCENTAGE_OF_VALUE",
  "FIXED_PER_UNIT",
  "PERCENTAGE_PLUS_FIXED",
  "OTHER",
]);

const ZERO_RATE_TAXABILITIES = new Set([
  "NIL_RATED",
  "EXEMPT",
  "NON_TAXABLE",
  "ZERO_RATED",
  "OUTSIDE_SCOPE",
]);

const ZERO_RATE_ENTRY_TYPES = new Set([
  "NIL_RATED",
  "EXEMPT",
  "NON_TAXABLE",
  "ZERO_RATED",
  "CESS_ONLY",
]);

function isIsoDate(
  value: string,
): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value
    .split("-")
    .map(Number);

  const date = new Date(
    Date.UTC(year, month - 1, day),
  );

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function hasPositiveValue(
  value: number | null | undefined,
): boolean {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value > 0
  );
}

function pushError(
  issues: IndiaGstRateValidationIssue[],
  input: {
    code: string;
    message: string;
    recordIndex: number;
    classificationCode?: string;
    field?: string;
  },
): void {
  issues.push({
    severity: "ERROR",
    ...input,
  });
}

function validateRecord(
  dataset: IndiaGstRateDataset,
  record: IndiaGstRateSourceRecord,
  index: number,
): IndiaGstRateValidationIssue[] {
  const issues: IndiaGstRateValidationIssue[] = [];

  const code = normalizeRateClassificationCode(
    record.classificationCode ?? "",
  );

  if (
    !CLASSIFICATION_SYSTEMS.has(
      record.classificationSystem as string,
    )
  ) {
    pushError(issues, {
      code: "CLASSIFICATION_SYSTEM_INVALID",
      message:
        "classificationSystem must be HSN or SAC.",
      recordIndex: index,
      classificationCode: code,
      field: "classificationSystem",
    });
  }

  if (!code) {
    pushError(issues, {
      code: "CLASSIFICATION_CODE_REQUIRED",
      message:
        "classificationCode is required.",
      recordIndex: index,
      field: "classificationCode",
    });
  } else if (!/^\d+$/.test(code)) {
    pushError(issues, {
      code: "CLASSIFICATION_CODE_INVALID",
      message:
        "Indian GST classification codes must contain digits only.",
      recordIndex: index,
      classificationCode: code,
      field: "classificationCode",
    });
  }

  if (
    CLASSIFICATION_SYSTEMS.has(
      record.classificationSystem as string,
    ) &&
    /^\d+$/.test(code)
  ) {
    const allowedLengths =
      record.classificationSystem === "HSN"
        ? [2, 4, 6, 8]
        : [2, 4, 5, 6];

    if (!allowedLengths.includes(code.length)) {
      pushError(issues, {
        code: "CLASSIFICATION_CODE_LENGTH_INVALID",
        message:
          `${record.classificationSystem} code ${code} has an unsupported length.`,
        recordIndex: index,
        classificationCode: code,
        field: "classificationCode",
      });
    }
  }

  const matchScope = record.matchScope ?? "EXACT";

  if (!MATCH_SCOPES.has(matchScope as string)) {
    pushError(issues, {
      code: "MATCH_SCOPE_INVALID",
      message: "matchScope is invalid.",
      recordIndex: index,
      classificationCode: code,
      field: "matchScope",
    });
  }

  if (
    record.classificationSystem === "HSN" &&
    ["GROUP", "CLASS", "CODE"].includes(
      matchScope,
    )
  ) {
    pushError(issues, {
      code: "MATCH_SCOPE_SYSTEM_MISMATCH",
      message:
        `${matchScope} is not a valid HSN match scope.`,
      recordIndex: index,
      classificationCode: code,
      field: "matchScope",
    });
  }

  if (
    record.classificationSystem === "SAC" &&
    [
      "CHAPTER",
      "HEADING",
      "SUBHEADING",
      "TARIFF_ITEM",
    ].includes(matchScope)
  ) {
    pushError(issues, {
      code: "MATCH_SCOPE_SYSTEM_MISMATCH",
      message:
        `${matchScope} is not a valid SAC match scope.`,
      recordIndex: index,
      classificationCode: code,
      field: "matchScope",
    });
  }

  if (
    !RATE_ENTRY_TYPES.has(
      record.rateEntryType as string,
    )
  ) {
    pushError(issues, {
      code: "RATE_ENTRY_TYPE_INVALID",
      message: "rateEntryType is invalid.",
      recordIndex: index,
      classificationCode: code,
      field: "rateEntryType",
    });
  }

  if (
    !TAXABILITIES.has(record.taxability as string)
  ) {
    pushError(issues, {
      code: "TAXABILITY_INVALID",
      message: "taxability is invalid.",
      recordIndex: index,
      classificationCode: code,
      field: "taxability",
    });
  }

  if (!record.notificationNumber?.trim()) {
    pushError(issues, {
      code: "NOTIFICATION_NUMBER_REQUIRED",
      message: "notificationNumber is required.",
      recordIndex: index,
      classificationCode: code,
      field: "notificationNumber",
    });
  }

  if (
    record.notificationDate &&
    !isIsoDate(record.notificationDate)
  ) {
    pushError(issues, {
      code: "NOTIFICATION_DATE_INVALID",
      message:
        "notificationDate must be a valid YYYY-MM-DD date.",
      recordIndex: index,
      classificationCode: code,
      field: "notificationDate",
    });
  }

  const effectiveFrom =
    record.effectiveFrom ?? dataset.effectiveFrom;

  if (!isIsoDate(effectiveFrom)) {
    pushError(issues, {
      code: "EFFECTIVE_FROM_INVALID",
      message:
        "effectiveFrom must be a valid YYYY-MM-DD date.",
      recordIndex: index,
      classificationCode: code,
      field: "effectiveFrom",
    });
  }

  const effectiveTo =
    record.effectiveTo ?? dataset.effectiveTo ?? null;

  if (effectiveTo && !isIsoDate(effectiveTo)) {
    pushError(issues, {
      code: "EFFECTIVE_TO_INVALID",
      message:
        "effectiveTo must be a valid YYYY-MM-DD date.",
      recordIndex: index,
      classificationCode: code,
      field: "effectiveTo",
    });
  }

  if (
    effectiveTo &&
    isIsoDate(effectiveFrom) &&
    isIsoDate(effectiveTo) &&
    effectiveTo < effectiveFrom
  ) {
    pushError(issues, {
      code: "EFFECTIVE_RANGE_INVALID",
      message:
        "effectiveTo cannot precede effectiveFrom.",
      recordIndex: index,
      classificationCode: code,
      field: "effectiveTo",
    });
  }

  const rates = {
    totalGstRate: record.totalGstRate ?? 0,
    cgstRate: record.cgstRate ?? 0,
    sgstRate: record.sgstRate ?? 0,
    igstRate: record.igstRate ?? 0,
    utgstRate: record.utgstRate ?? 0,
  };

  try {
    validateRateComponents(rates);
  } catch (error) {
    pushError(issues, {
      code: "RATE_COMPONENTS_INVALID",
      message:
        error instanceof Error
          ? error.message
          : "Rate components are invalid.",
      recordIndex: index,
      classificationCode: code,
    });
  }

  if (
    ZERO_RATE_TAXABILITIES.has(
      record.taxability as string,
    ) &&
    Object.values(rates).some(
      (value) => value > 0,
    )
  ) {
    pushError(issues, {
      code: "ZERO_TAXABILITY_WITH_GST_RATE",
      message:
        `${record.taxability} entries must carry zero GST rates.`,
      recordIndex: index,
      classificationCode: code,
      field: "totalGstRate",
    });
  }

  if (
    ZERO_RATE_ENTRY_TYPES.has(
      record.rateEntryType as string,
    ) &&
    Object.values(rates).some(
      (value) => value > 0,
    )
  ) {
    pushError(issues, {
      code: "ZERO_RATE_ENTRY_WITH_GST_RATE",
      message:
        `${record.rateEntryType} entries must carry zero GST rates.`,
      recordIndex: index,
      classificationCode: code,
      field: "rateEntryType",
    });
  }

  if (
    record.rateEntryType === "CESS_ONLY" &&
    !hasPositiveValue(record.cessRate) &&
    !hasPositiveValue(record.cessAmount)
  ) {
    pushError(issues, {
      code: "CESS_ONLY_VALUE_REQUIRED",
      message:
        "CESS_ONLY entries require a positive cessRate or cessAmount.",
      recordIndex: index,
      classificationCode: code,
      field: "cessRate",
    });
  }

  if (record.cessRate !== null && record.cessRate !== undefined) {
    try {
      validateRatePercentage(
        record.cessRate,
        "cessRate",
      );
    } catch (error) {
      pushError(issues, {
        code: "CESS_RATE_INVALID",
        message:
          error instanceof Error
            ? error.message
            : "cessRate is invalid.",
        recordIndex: index,
        classificationCode: code,
        field: "cessRate",
      });
    }
  }

  if (
    record.cessAmount !== null &&
    record.cessAmount !== undefined &&
    (!Number.isFinite(record.cessAmount) ||
      record.cessAmount < 0)
  ) {
    pushError(issues, {
      code: "CESS_AMOUNT_INVALID",
      message:
        "cessAmount must be a finite non-negative number.",
      recordIndex: index,
      classificationCode: code,
      field: "cessAmount",
    });
  }

  const hasCessRate = hasPositiveValue(
    record.cessRate,
  );
  const hasCessAmount = hasPositiveValue(
    record.cessAmount,
  );

  if (
    record.cessCalculationBasis &&
    !CESS_BASES.has(
      record.cessCalculationBasis as string,
    )
  ) {
    pushError(issues, {
      code: "CESS_CALCULATION_BASIS_INVALID",
      message:
        "cessCalculationBasis is invalid.",
      recordIndex: index,
      classificationCode: code,
      field: "cessCalculationBasis",
    });
  }

  if (
    (hasCessRate || hasCessAmount) &&
    !record.cessCalculationBasis
  ) {
    pushError(issues, {
      code: "CESS_CALCULATION_BASIS_REQUIRED",
      message:
        "cessCalculationBasis is required when cess is supplied.",
      recordIndex: index,
      classificationCode: code,
      field: "cessCalculationBasis",
    });
  }

  if (
    hasCessAmount &&
    !record.cessUnitCode?.trim()
  ) {
    pushError(issues, {
      code: "CESS_UNIT_REQUIRED",
      message:
        "cessUnitCode is required when cessAmount is supplied.",
      recordIndex: index,
      classificationCode: code,
      field: "cessUnitCode",
    });
  }

  if (
    record.cessCalculationBasis ===
      "PERCENTAGE_OF_VALUE" &&
    !hasCessRate
  ) {
    pushError(issues, {
      code: "CESS_RATE_REQUIRED",
      message:
        "cessRate is required for PERCENTAGE_OF_VALUE.",
      recordIndex: index,
      classificationCode: code,
      field: "cessRate",
    });
  }

  if (
    record.cessCalculationBasis ===
      "FIXED_PER_UNIT" &&
    !hasCessAmount
  ) {
    pushError(issues, {
      code: "CESS_AMOUNT_REQUIRED",
      message:
        "cessAmount is required for FIXED_PER_UNIT.",
      recordIndex: index,
      classificationCode: code,
      field: "cessAmount",
    });
  }

  if (
    record.cessCalculationBasis ===
      "PERCENTAGE_PLUS_FIXED" &&
    (!hasCessRate || !hasCessAmount)
  ) {
    pushError(issues, {
      code: "CESS_COMBINATION_REQUIRED",
      message:
        "PERCENTAGE_PLUS_FIXED requires both cessRate and cessAmount.",
      recordIndex: index,
      classificationCode: code,
      field: "cessCalculationBasis",
    });
  }

  if (
    record.reverseChargeApplicable &&
    !record.reverseChargeCategory?.trim()
  ) {
    issues.push({
      severity: "WARNING",
      code: "REVERSE_CHARGE_CATEGORY_MISSING",
      message:
        "reverseChargeCategory is recommended when reverse charge applies.",
      recordIndex: index,
      classificationCode: code,
      field: "reverseChargeCategory",
    });
  }

  return issues;
}

export class IndiaGstRateDatasetValidator {
  validate(
    dataset: IndiaGstRateDataset,
  ): IndiaGstRateValidationResult {
    const issues: IndiaGstRateValidationIssue[] = [];
    const accepted: IndiaGstRateSourceRecord[] = [];
    const seen = new Set<string>();

    dataset.records.forEach((record, index) => {
      const recordIssues = validateRecord(
        dataset,
        record,
        index,
      );

      issues.push(...recordIssues);

      if (
        recordIssues.some(
          (issue) => issue.severity === "ERROR",
        )
      ) {
        return;
      }

      const effectiveFrom =
        record.effectiveFrom ?? dataset.effectiveFrom;

      const duplicateKey = [
        record.classificationSystem,
        normalizeRateClassificationCode(
          record.classificationCode,
        ),
        record.matchScope ?? "EXACT",
        record.rateEntryType,
        record.notificationNumber
          .trim()
          .toUpperCase(),
        record.notificationSerialNumber
          ?.trim()
          .toUpperCase() ?? "",
        effectiveFrom,
      ].join("|");

      if (seen.has(duplicateKey)) {
        issues.push({
          severity: "ERROR",
          code: "DUPLICATE_RATE_ENTRY",
          message:
            "Duplicate rate entry for classification, scope, entry type, notification, serial number and effective date.",
          recordIndex: index,
          classificationCode:
            record.classificationCode,
        });
        return;
      }

      seen.add(duplicateKey);
      accepted.push(record);
    });

    const rejectedRecordCount =
      dataset.records.length - accepted.length;

    const warningCount = issues.filter(
      (issue) => issue.severity === "WARNING",
    ).length;

    return {
      valid: issues.every(
        (issue) => issue.severity !== "ERROR",
      ),
      sourceRecordCount: dataset.records.length,
      acceptedRecordCount: accepted.length,
      rejectedRecordCount,
      warningCount,
      issues,
      records: accepted,
    };
  }
}
