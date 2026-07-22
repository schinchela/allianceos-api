import type {
  IndiaGstValidationIssue,
  IndiaGstValidationReport,
} from "../contracts/indiaGstValidationReport.types.js";
import { createId } from "../shared/ids.js";
import { nowIso } from "../shared/dates.js";
import { writeJson } from "../shared/files.js";

export function buildValidationReport(
  datasetId: string,
  sourceRecordCount: number,
  issues: IndiaGstValidationIssue[],
  normalizedRecordCount?: number,
): IndiaGstValidationReport {
  return {
    schemaVersion: "1.0.0",
    reportId: createId("gval"),
    datasetId,
    valid: !issues.some(
      (issue) => issue.severity === "ERROR",
    ),
    generatedAt: nowIso(),
    sourceRecordCount,
    ...(normalizedRecordCount !== undefined
      ? { normalizedRecordCount }
      : {}),
    errorCount: issues.filter(
      (issue) => issue.severity === "ERROR",
    ).length,
    warningCount: issues.filter(
      (issue) => issue.severity === "WARNING",
    ).length,
    infoCount: issues.filter(
      (issue) => issue.severity === "INFO",
    ).length,
    manualReviewCount: issues.filter(
      (issue) =>
        issue.code ===
        "MANUAL_REVIEW_REQUIRED",
    ).length,
    issues,
  };
}

export async function writeValidationReport(
  filePath: string,
  report: IndiaGstValidationReport,
): Promise<void> {
  await writeJson(filePath, report);
}
