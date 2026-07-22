import type {
  IndiaClassificationSourceRecord,
} from "../indiaClassificationDataset.types";

import type {
  IndiaClassificationColumnMapping,
  IndiaClassificationSourceParseIssue,
} from "./indiaClassificationSourceAdapter.types";

import {
  cleanSourceValue,
  lookupMappedValue,
  parseKeywordList,
  parseSourceBoolean,
} from "./indiaClassificationSourceAdapter.utils";

export interface IndiaClassificationRecordMapResult {
  record:
    | IndiaClassificationSourceRecord
    | null;
  issues: IndiaClassificationSourceParseIssue[];
}

function parseSourceMetadata(
  value: unknown,
): Record<string, unknown> {
  if (
    value &&
    typeof value === "object" &&
    !Array.isArray(value)
  ) {
    return {
      ...(value as Record<string, unknown>),
    };
  }

  if (typeof value !== "string") {
    return {};
  }

  const trimmed = value.trim();

  if (!trimmed) {
    return {};
  }

  try {
    const parsed = JSON.parse(trimmed);

    return parsed &&
      typeof parsed === "object" &&
      !Array.isArray(parsed)
      ? {
          ...(parsed as Record<string, unknown>),
        }
      : {};
  } catch {
    return {};
  }
}

export function mapIndiaClassificationSourceRecord(
  row: Record<string, unknown>,
  rowNumber: number,
  mapping: IndiaClassificationColumnMapping,
): IndiaClassificationRecordMapResult {
  const issues:
    IndiaClassificationSourceParseIssue[] =
      [];

  const code = cleanSourceValue(
    lookupMappedValue(
      row,
      mapping.code,
    ),
  );

  const description = cleanSourceValue(
    lookupMappedValue(
      row,
      mapping.description,
    ),
  );

  if (!code) {
    issues.push({
      severity: "ERROR",
      code: "SOURCE_CODE_REQUIRED",
      message:
        "The mapped classification code is empty.",
      rowNumber,
      field: "code",
    });
  }

  if (!description) {
    issues.push({
      severity: "ERROR",
      code: "SOURCE_DESCRIPTION_REQUIRED",
      message:
        "The mapped classification description is empty.",
      rowNumber,
      field: "description",
    });
  }

  if (!code || !description) {
    return {
      record: null,
      issues,
    };
  }

  return {
    record: {
      code,
      description,
      shortDescription: cleanSourceValue(
        lookupMappedValue(
          row,
          mapping.shortDescription,
        ),
      ),
      parentCode: cleanSourceValue(
        lookupMappedValue(
          row,
          mapping.parentCode,
        ),
      ),
      hierarchyLevel:
        (cleanSourceValue(
          lookupMappedValue(
            row,
            mapping.hierarchyLevel,
          ),
        ) as
          | IndiaClassificationSourceRecord["hierarchyLevel"]
          | null) ?? undefined,
      sectionCode: cleanSourceValue(
        lookupMappedValue(
          row,
          mapping.sectionCode,
        ),
      ),
      chapterCode: cleanSourceValue(
        lookupMappedValue(
          row,
          mapping.chapterCode,
        ),
      ),
      headingCode: cleanSourceValue(
        lookupMappedValue(
          row,
          mapping.headingCode,
        ),
      ),
      subheadingCode: cleanSourceValue(
        lookupMappedValue(
          row,
          mapping.subheadingCode,
        ),
      ),
      tariffItemCode: cleanSourceValue(
        lookupMappedValue(
          row,
          mapping.tariffItemCode,
        ),
      ),
      unitOfQuantityCode:
        cleanSourceValue(
          lookupMappedValue(
            row,
            mapping.unitOfQuantityCode,
          ),
        ),
      keywords: parseKeywordList(
        lookupMappedValue(
          row,
          mapping.keywords,
        ),
      ),
      sourceSerialNumber:
        cleanSourceValue(
          lookupMappedValue(
            row,
            mapping.sourceSerialNumber,
          ),
        ),
      sourceNote: cleanSourceValue(
        lookupMappedValue(
          row,
          mapping.sourceNote,
        ),
      ),
      effectiveFrom: cleanSourceValue(
        lookupMappedValue(
          row,
          mapping.effectiveFrom,
        ),
      ),
      effectiveTo: cleanSourceValue(
        lookupMappedValue(
          row,
          mapping.effectiveTo,
        ),
      ),
      active: parseSourceBoolean(
        lookupMappedValue(
          row,
          mapping.active,
        ),
        true,
      ),
      metadata: {
        ...parseSourceMetadata(
          row.metadata,
        ),
        sourceRowNumber: rowNumber,
      },
    },
    issues,
  };
}
