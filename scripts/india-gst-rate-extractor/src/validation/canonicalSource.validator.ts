import type {
  IndiaGstValidationIssue,
} from "../contracts/indiaGstValidationReport.types.js";
import type {
  IndiaGstStatutorySourceDataset,
} from "../contracts/indiaGstStatutorySourceRecord.types.js";
import { isIsoDate } from "../shared/dates.js";

export function validateCanonicalSourceDataset(
  dataset: IndiaGstStatutorySourceDataset,
): IndiaGstValidationIssue[] {
  const issues: IndiaGstValidationIssue[] =
    [];
  const ids = new Set<string>();

  dataset.records.forEach((record, index) => {
    if (ids.has(record.sourceRecordId)) {
      issues.push({
        severity: "ERROR",
        code: "DUPLICATE_SOURCE_RECORD_ID",
        message:
          "Source record ID must be unique.",
        sourceRecordId:
          record.sourceRecordId,
        recordIndex: index,
      });
    }

    ids.add(record.sourceRecordId);

    if (
      !isIsoDate(
        record.notification.notificationDate,
      )
    ) {
      issues.push({
        severity: "ERROR",
        code: "INVALID_NOTIFICATION_DATE",
        message:
          "Notification date must use yyyy-MM-dd.",
        sourceRecordId:
          record.sourceRecordId,
        recordIndex: index,
        field:
          "notification.notificationDate",
      });
    }

    if (
      !isIsoDate(
        record.effectivePeriod.effectiveFrom,
      )
    ) {
      issues.push({
        severity: "ERROR",
        code: "INVALID_EFFECTIVE_FROM",
        message:
          "Effective-from date must use yyyy-MM-dd.",
        sourceRecordId:
          record.sourceRecordId,
        recordIndex: index,
        field:
          "effectivePeriod.effectiveFrom",
      });
    }

    if (
      record.extraction.manualReviewRequired &&
      record.extraction.manualReviewReasons
        .length === 0
    ) {
      issues.push({
        severity: "ERROR",
        code:
          "MANUAL_REVIEW_REASON_REQUIRED",
        message:
          "Manual-review records must include at least one reason.",
        sourceRecordId:
          record.sourceRecordId,
        recordIndex: index,
        field:
          "extraction.manualReviewReasons",
      });
    }

    if (
      record.classificationExpression
        .rawClassificationExpression.length ===
      0
    ) {
      issues.push({
        severity: "ERROR",
        code:
          "RAW_CLASSIFICATION_EXPRESSION_REQUIRED",
        message:
          "Raw classification expression is required.",
        sourceRecordId:
          record.sourceRecordId,
        recordIndex: index,
      });
    }
  });

  return issues;
}
