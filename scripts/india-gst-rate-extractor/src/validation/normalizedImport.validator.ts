import type {
  IndiaGstNormalizedImportDataset,
} from "../contracts/indiaGstNormalizedImportRecord.types.js";
import type {
  IndiaGstValidationIssue,
} from "../contracts/indiaGstValidationReport.types.js";
import { isIsoDate } from "../shared/dates.js";
import {
  INDIA_GST_ANY_CHAPTER_CODE,
} from "../normalization/matchScope.resolver.js";

function near(
  left: number,
  right: number,
): boolean {
  return (
    Math.abs(left - right) <
    0.000001
  );
}

export function validateNormalizedImportDataset(
  dataset:
    IndiaGstNormalizedImportDataset,
): IndiaGstValidationIssue[] {
  const issues:
    IndiaGstValidationIssue[] = [];
  const keys = new Set<string>();

  dataset.records.forEach(
    (record, index) => {
      const key = [
        record.classificationSystem,
        record.classificationCode,
        record.matchScope,
        record.rateEntryType,
        record.taxability,
        record.totalGstRate,
        record.scheduleCode ?? "",
        record.effectiveFrom ??
          dataset.effectiveFrom,
        record.notificationNumber,
        record
          .notificationSerialNumber ??
          "",
        record
          .notificationEntryDescription,
      ].join("|");

      if (keys.has(key)) {
        issues.push({
          severity: "ERROR",
          code:
            "DUPLICATE_NORMALIZED_KEY",
          message:
            "Duplicate normalized effective-date key detected.",
          recordIndex: index,
          classificationCode:
            record.classificationCode,
        });
      }

      keys.add(key);

      const wildcard =
        record.classificationCode ===
          INDIA_GST_ANY_CHAPTER_CODE ||
        record.matchScope ===
          "ANY_CHAPTER";

      if (wildcard) {
        if (
          record.classificationCode !==
            INDIA_GST_ANY_CHAPTER_CODE ||
          record.matchScope !==
            "ANY_CHAPTER"
        ) {
          issues.push({
            severity: "ERROR",
            code:
              "INVALID_ANY_CHAPTER_PAIR",
            message:
              "Any Chapter records must use classificationCode '*' together with matchScope 'ANY_CHAPTER'.",
            recordIndex: index,
            classificationCode:
              record.classificationCode,
          });
        }

        if (
          record.metadata
            ?.manualReviewRequired !==
          true
        ) {
          issues.push({
            severity: "ERROR",
            code:
              "ANY_CHAPTER_REVIEW_REQUIRED",
            message:
              "Any Chapter records must require manual legal review.",
            recordIndex: index,
            classificationCode:
              record.classificationCode,
          });
        }

        if (
          record
            .automaticActivationAllowed !==
            false ||
          record.metadata
            ?.automaticActivationAllowed !==
            false
        ) {
          issues.push({
            severity: "ERROR",
            code:
              "ANY_CHAPTER_AUTO_ACTIVATION_FORBIDDEN",
            message:
              "Any Chapter records must prohibit automatic activation.",
            recordIndex: index,
            classificationCode:
              record.classificationCode,
          });
        }

        if (
          !record
            .notificationEntryDescription
            ?.trim()
        ) {
          issues.push({
            severity: "ERROR",
            code:
              "ANY_CHAPTER_DESCRIPTION_REQUIRED",
            message:
              "Any Chapter records require a statutory description restriction.",
            recordIndex: index,
            classificationCode:
              record.classificationCode,
          });
        }
      } else if (
        !/^\d{2}(?:\d{2}){0,3}$/u.test(
          record.classificationCode,
        )
      ) {
        issues.push({
          severity: "ERROR",
          code:
            "INVALID_CLASSIFICATION_CODE",
          message:
            "Classification code must contain 2, 4, 6 or 8 digits, or '*' for an Any Chapter rule.",
          recordIndex: index,
          classificationCode:
            record.classificationCode,
        });
      }

      if (
        record.metadata
          ?.manualReviewRequired ===
          true &&
        (
          record
            .automaticActivationAllowed !==
            false ||
          record.metadata
            .automaticActivationAllowed !==
            false
        )
      ) {
        issues.push({
          severity: "ERROR",
          code:
            "REVIEW_RECORD_AUTO_ACTIVATION_FORBIDDEN",
          message:
            "A record requiring manual review cannot allow automatic activation.",
          recordIndex: index,
          classificationCode:
            record.classificationCode,
        });
      }

      if (
        record.notificationDate &&
        !isIsoDate(
          record.notificationDate,
        )
      ) {
        issues.push({
          severity: "ERROR",
          code:
            "INVALID_NOTIFICATION_DATE",
          message:
            "Notification date must use yyyy-MM-dd.",
          recordIndex: index,
        });
      }

      if (
        record.effectiveFrom &&
        !isIsoDate(
          record.effectiveFrom,
        )
      ) {
        issues.push({
          severity: "ERROR",
          code:
            "INVALID_EFFECTIVE_FROM",
          message:
            "Effective-from date must use yyyy-MM-dd.",
          recordIndex: index,
        });
      }

      if (
        record.cgstRate !== undefined &&
        record.sgstRate !== undefined &&
        !near(
          record.cgstRate +
            record.sgstRate,
          record.totalGstRate,
        )
      ) {
        issues.push({
          severity: "ERROR",
          code:
            "INTRA_STATE_COMPONENT_MISMATCH",
          message:
            "CGST plus SGST must equal total GST.",
          recordIndex: index,
        });
      }

      if (
        record.igstRate !== undefined &&
        !near(
          record.igstRate,
          record.totalGstRate,
        )
      ) {
        issues.push({
          severity: "ERROR",
          code:
            "INTER_STATE_COMPONENT_MISMATCH",
          message:
            "IGST must equal total GST.",
          recordIndex: index,
        });
      }

      if (
        [
          "NIL_RATED",
          "EXEMPT",
          "NON_TAXABLE",
          "ZERO_RATED",
          "OUTSIDE_SCOPE",
        ].includes(
          record.taxability,
        ) &&
        !near(
          record.totalGstRate,
          0,
        )
      ) {
        issues.push({
          severity: "ERROR",
          code:
            "ZERO_TAXABILITY_RATE_CONFLICT",
          message:
            "Selected taxability requires zero total GST.",
          recordIndex: index,
        });
      }

      if (
        record.metadata
          ?.manualReviewRequired ===
        true
      ) {
        issues.push({
          severity: "WARNING",
          code:
            "MANUAL_REVIEW_REQUIRED",
          message:
            "Record remains subject to manual legal review.",
          recordIndex: index,
          classificationCode:
            record.classificationCode,
        });
      }
    },
  );

  return issues;
}
