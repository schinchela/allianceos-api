import type {
  IndiaGstStagingImportReport,
  IndiaGstStagingImportResult,
} from "../contracts/indiaGstStagingImport.types.js";
import { writeJson } from "../shared/files.js";

export function buildStagingImportReport(
  result: IndiaGstStagingImportResult,
): IndiaGstStagingImportReport {
  const validationIssues =
    result.issues;

  return {
    valid: result.valid,
    stagingDatasetId:
      result.stagingDataset
        .stagingDatasetId,
    sourceDatasetId:
      result.stagingDataset
        .sourceDatasetId,
    sourceVersion:
      result.stagingDataset
        .sourceVersion,
    lawVersion:
      result.stagingDataset.lawVersion,
    normalizedRecordCount:
      result.stagingDataset
        .normalizedRecordCount,
    stagedRecordCount:
      result.stagingDataset.records
        .length,
    readyForActivationCount:
      result.stagingDataset
        .readyForActivationCount,
    quarantinedCount:
      result.stagingDataset
        .quarantinedCount,
    duplicateCount:
      result.stagingDataset
        .duplicateCount,
    rejectedCount:
      result.stagingDataset
        .rejectedCount,
    activationBlocked:
      result.stagingDataset
        .activationBlocked,
    activationBlockReasons:
      result.stagingDataset
        .activationBlockReasons,
    errorCount:
      validationIssues.filter(
        (issue) =>
          issue.severity === "ERROR",
      ).length,
    warningCount:
      validationIssues.filter(
        (issue) =>
          issue.severity === "WARNING",
      ).length,
    infoCount:
      validationIssues.filter(
        (issue) =>
          issue.severity === "INFO",
      ).length,
    issues: validationIssues,
  };
}

export async function writeStagingImportReport(
  outputPath: string,
  result: IndiaGstStagingImportResult,
): Promise<void> {
  await writeJson(
    outputPath,
    buildStagingImportReport(result),
  );
}
