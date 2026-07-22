import type {
  IndiaGstNormalizedImportDataset,
} from "../contracts/indiaGstNormalizedImportRecord.types.js";
import type {
  IndiaGstValidationIssue,
} from "../contracts/indiaGstValidationReport.types.js";

export function validateNormalizedProvenance(
  dataset: IndiaGstNormalizedImportDataset,
): IndiaGstValidationIssue[] {
  const issues: IndiaGstValidationIssue[] =
    [];

  dataset.records.forEach((record, index) => {
    const metadata = record.metadata;

    if (!metadata.sourceRecordId) {
      issues.push({
        severity: "ERROR",
        code: "SOURCE_RECORD_ID_REQUIRED",
        message:
          "Normalized record must retain its source record ID.",
        recordIndex: index,
      });
    }

    if (!metadata.sourceFile) {
      issues.push({
        severity: "ERROR",
        code: "SOURCE_FILE_REQUIRED",
        message:
          "Normalized record must retain its source file.",
        recordIndex: index,
      });
    }

    if (
      !metadata.sourceFileChecksumSha256
    ) {
      issues.push({
        severity: "ERROR",
        code: "SOURCE_CHECKSUM_REQUIRED",
        message:
          "Normalized record must retain its source checksum.",
        recordIndex: index,
      });
    }

    if (
      !metadata.rawClassificationExpression
    ) {
      issues.push({
        severity: "ERROR",
        code:
          "RAW_CLASSIFICATION_EXPRESSION_REQUIRED",
        message:
          "Normalized record must retain the original legal classification expression.",
        recordIndex: index,
      });
    }
  });

  return issues;
}
