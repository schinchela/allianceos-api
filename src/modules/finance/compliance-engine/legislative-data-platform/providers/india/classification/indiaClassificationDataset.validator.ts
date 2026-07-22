import {
  normalizeClassificationCode,
} from "../../../classification";

import {
  deriveIndiaClassificationHierarchy,
  isIndiaClassificationLeaf,
} from "./indiaClassificationHierarchy";

import type {
  IndiaClassificationDataset,
  IndiaClassificationSourceRecord,
  IndiaClassificationValidatedRecord,
  IndiaClassificationValidationIssue,
  IndiaClassificationValidationResult,
} from "./indiaClassificationDataset.types";

function isIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function allowedCodeLengths(
  system: "HSN" | "SAC",
): number[] {
  return system === "HSN"
    ? [2, 4, 6, 8]
    : [2, 4, 5, 6];
}

function validateRecord(
  dataset: IndiaClassificationDataset,
  record: IndiaClassificationSourceRecord,
  index: number,
): {
  record: IndiaClassificationValidatedRecord | null;
  issues: IndiaClassificationValidationIssue[];
} {
  const issues: IndiaClassificationValidationIssue[] =
    [];

  const normalizedCode =
    normalizeClassificationCode(record.code);

  if (!normalizedCode) {
    issues.push({
      severity: "ERROR",
      code: "CODE_REQUIRED",
      message:
        "Classification code is required.",
      recordIndex: index,
      field: "code",
    });
  }

  if (!/^\d+$/.test(normalizedCode)) {
    issues.push({
      severity: "ERROR",
      code: "CODE_NUMERIC_REQUIRED",
      message:
        "Indian HSN/SAC codes must contain digits only.",
      recordIndex: index,
      classificationCode:
        normalizedCode || record.code,
      field: "code",
    });
  }

  if (
    normalizedCode &&
    !allowedCodeLengths(
      dataset.classificationSystem,
    ).includes(normalizedCode.length)
  ) {
    issues.push({
      severity: "ERROR",
      code: "CODE_LENGTH_INVALID",
      message:
        `${dataset.classificationSystem} code ${normalizedCode} has an unsupported length.`,
      recordIndex: index,
      classificationCode: normalizedCode,
      field: "code",
    });
  }

  const description =
    record.description?.trim() ?? "";

  if (!description) {
    issues.push({
      severity: "ERROR",
      code: "DESCRIPTION_REQUIRED",
      message:
        "Classification description is required.",
      recordIndex: index,
      classificationCode: normalizedCode,
      field: "description",
    });
  }

  const effectiveFrom =
    record.effectiveFrom ??
    dataset.effectiveFrom;

  if (!isIsoDate(effectiveFrom)) {
    issues.push({
      severity: "ERROR",
      code: "EFFECTIVE_FROM_INVALID",
      message:
        "effectiveFrom must use YYYY-MM-DD format.",
      recordIndex: index,
      classificationCode: normalizedCode,
      field: "effectiveFrom",
    });
  }

  const effectiveTo =
    record.effectiveTo ??
    dataset.effectiveTo ??
    null;

  if (
    effectiveTo &&
    !isIsoDate(effectiveTo)
  ) {
    issues.push({
      severity: "ERROR",
      code: "EFFECTIVE_TO_INVALID",
      message:
        "effectiveTo must use YYYY-MM-DD format.",
      recordIndex: index,
      classificationCode: normalizedCode,
      field: "effectiveTo",
    });
  }

  if (
    effectiveTo &&
    isIsoDate(effectiveFrom) &&
    isIsoDate(effectiveTo) &&
    effectiveTo < effectiveFrom
  ) {
    issues.push({
      severity: "ERROR",
      code: "EFFECTIVE_RANGE_INVALID",
      message:
        "effectiveTo cannot precede effectiveFrom.",
      recordIndex: index,
      classificationCode: normalizedCode,
      field: "effectiveTo",
    });
  }

  const derived =
    deriveIndiaClassificationHierarchy(
      dataset.classificationSystem,
      normalizedCode,
    );

  const parentCode = record.parentCode
    ? normalizeClassificationCode(
        record.parentCode,
      )
    : derived.parentCode;

  if (
    parentCode &&
    !normalizedCode.startsWith(parentCode)
  ) {
    issues.push({
      severity: "ERROR",
      code: "PARENT_CODE_INVALID",
      message:
        `Parent code ${parentCode} is not a prefix of ${normalizedCode}.`,
      recordIndex: index,
      classificationCode: normalizedCode,
      field: "parentCode",
    });
  }

  if (
    record.hierarchyLevel &&
    record.hierarchyLevel !==
      derived.hierarchyLevel
  ) {
    issues.push({
      severity: "WARNING",
      code: "HIERARCHY_LEVEL_OVERRIDE",
      message:
        `Supplied hierarchy level ${record.hierarchyLevel} overrides derived level ${derived.hierarchyLevel}.`,
      recordIndex: index,
      classificationCode: normalizedCode,
      field: "hierarchyLevel",
    });
  }

  if (
    issues.some(
      (issue) =>
        issue.severity === "ERROR",
    )
  ) {
    return {
      record: null,
      issues,
    };
  }

  return {
    record: {
      sourceIndex: index,
      classificationSystem:
        dataset.classificationSystem,
      code: record.code.trim(),
      normalizedCode,
      description,
      shortDescription:
        record.shortDescription?.trim() ||
        null,
      hierarchyLevel:
        record.hierarchyLevel ??
        derived.hierarchyLevel,
      parentCode,
      sectionCode:
        record.sectionCode ??
        derived.sectionCode,
      chapterCode:
        record.chapterCode ??
        derived.chapterCode,
      headingCode:
        record.headingCode ??
        derived.headingCode,
      subheadingCode:
        record.subheadingCode ??
        derived.subheadingCode,
      tariffItemCode:
        record.tariffItemCode ??
        derived.tariffItemCode,
      unitOfQuantityCode:
        record.unitOfQuantityCode?.trim() ||
        null,
      keywords: Array.from(
        new Set(
          (record.keywords ?? [])
            .map((item) => item.trim())
            .filter(Boolean),
        ),
      ),
      sourceSerialNumber:
        record.sourceSerialNumber?.trim() ||
        null,
      sourceNote:
        record.sourceNote?.trim() || null,
      effectiveFrom,
      effectiveTo,
      active: record.active !== false,
      metadata: record.metadata ?? null,
    },
    issues,
  };
}

export class IndiaClassificationDatasetValidator {
  validate(
    dataset: IndiaClassificationDataset,
  ): IndiaClassificationValidationResult {
    const issues: IndiaClassificationValidationIssue[] =
      [];
    const records: IndiaClassificationValidatedRecord[] =
      [];
    const seen = new Map<string, number>();

    if (!dataset.datasetId.trim()) {
      issues.push({
        severity: "ERROR",
        code: "DATASET_ID_REQUIRED",
        message: "datasetId is required.",
        field: "datasetId",
      });
    }

    if (!dataset.sourceAuthority.trim()) {
      issues.push({
        severity: "ERROR",
        code: "SOURCE_AUTHORITY_REQUIRED",
        message:
          "sourceAuthority is required.",
        field: "sourceAuthority",
      });
    }

    if (!dataset.sourceDocumentName.trim()) {
      issues.push({
        severity: "ERROR",
        code: "SOURCE_DOCUMENT_REQUIRED",
        message:
          "sourceDocumentName is required.",
        field: "sourceDocumentName",
      });
    }

    if (!dataset.sourceVersion.trim()) {
      issues.push({
        severity: "ERROR",
        code: "SOURCE_VERSION_REQUIRED",
        message:
          "sourceVersion is required.",
        field: "sourceVersion",
      });
    }

    if (!isIsoDate(dataset.effectiveFrom)) {
      issues.push({
        severity: "ERROR",
        code: "DATASET_EFFECTIVE_FROM_INVALID",
        message:
          "Dataset effectiveFrom must use YYYY-MM-DD format.",
        field: "effectiveFrom",
      });
    }

    dataset.records.forEach(
      (sourceRecord, index) => {
        const result = validateRecord(
          dataset,
          sourceRecord,
          index,
        );

        issues.push(...result.issues);

        if (!result.record) {
          return;
        }

        const duplicateKey = [
          result.record.classificationSystem,
          result.record.normalizedCode,
          result.record.effectiveFrom,
        ].join("|");

        const existingIndex =
          seen.get(duplicateKey);

        if (existingIndex !== undefined) {
          issues.push({
            severity: "ERROR",
            code: "DUPLICATE_CODE",
            message:
              `Duplicate classification ${result.record.normalizedCode} for the same effective date.`,
            recordIndex: index,
            classificationCode:
              result.record.normalizedCode,
            field: "code",
          });

          return;
        }

        seen.set(duplicateKey, index);
        records.push(result.record);
      },
    );

    const availableCodes = new Set(
      records.map(
        (record) => record.normalizedCode,
      ),
    );

    for (const record of records) {
      if (
        record.parentCode &&
        !availableCodes.has(record.parentCode)
      ) {
        issues.push({
          severity: "WARNING",
          code: "PARENT_NOT_IN_DATASET",
          message:
            `Parent classification ${record.parentCode} is not present in this import dataset.`,
          recordIndex: record.sourceIndex,
          classificationCode:
            record.normalizedCode,
          field: "parentCode",
        });
      }

      const expectedLeaf =
        isIndiaClassificationLeaf(
          record.classificationSystem,
          record.normalizedCode,
        );

      if (
        expectedLeaf &&
        record.description.length < 3
      ) {
        issues.push({
          severity: "WARNING",
          code: "LEAF_DESCRIPTION_SHORT",
          message:
            "Leaf classification has an unusually short description.",
          recordIndex: record.sourceIndex,
          classificationCode:
            record.normalizedCode,
          field: "description",
        });
      }
    }

    const errorIndexes = new Set(
      issues
        .filter(
          (issue) =>
            issue.severity === "ERROR" &&
            issue.recordIndex !== undefined,
        )
        .map((issue) => issue.recordIndex),
    );

    const acceptedRecords = records.filter(
      (record) =>
        !errorIndexes.has(record.sourceIndex),
    );

    const rejectedRecordCount =
      dataset.records.length -
      acceptedRecords.length;

    const warningCount = issues.filter(
      (issue) =>
        issue.severity === "WARNING",
    ).length;

    return {
      valid:
        issues.every(
          (issue) =>
            issue.severity !== "ERROR",
        ),
      datasetId: dataset.datasetId,
      classificationSystem:
        dataset.classificationSystem,
      sourceRecordCount:
        dataset.records.length,
      acceptedRecordCount:
        acceptedRecords.length,
      rejectedRecordCount,
      warningCount,
      issues,
      records: acceptedRecords,
    };
  }
}
