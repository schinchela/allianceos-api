import type {
  IndiaGstStatutorySourceDataset,
  IndiaGstStatutorySourceRecord,
} from "../contracts/indiaGstStatutorySourceRecord.types.js";
import type {
  IndiaGstValidationIssue,
} from "../contracts/indiaGstValidationReport.types.js";
import { isIsoDate } from "../shared/dates.js";

const RATE_EPSILON = 0.000001;

const EXPECTED_COMPONENT_RATES:
  Readonly<Record<string, number>> = {
    SCHEDULE_I: 2.5,
    SCHEDULE_II: 9,
    SCHEDULE_III: 20,
    SCHEDULE_IV: 1.5,
    SCHEDULE_V: 0.125,
    SCHEDULE_VI: 0.75,
    SCHEDULE_VII: 14,
  };

function near(
  left: number,
  right: number,
): boolean {
  return (
    Math.abs(left - right) <
    RATE_EPSILON
  );
}

function issue(
  record: IndiaGstStatutorySourceRecord,
  recordIndex: number,
  severity: IndiaGstValidationIssue["severity"],
  code: string,
  message: string,
  field?: string,
): IndiaGstValidationIssue {
  return {
    severity,
    code,
    message,
    sourceRecordId:
      record.sourceRecordId,
    recordIndex,
    ...(field ? { field } : {}),
  };
}

export function validateStatutorySourceDataset(
  dataset: IndiaGstStatutorySourceDataset,
): IndiaGstValidationIssue[] {
  const issues: IndiaGstValidationIssue[] =
    [];
  const sourceRecordIds = new Set<string>();
  const scheduleSerialKeys =
    new Set<string>();

  if (
    dataset.schemaVersion !== "1.0.0"
  ) {
    issues.push({
      severity: "ERROR",
      code: "UNSUPPORTED_SCHEMA_VERSION",
      message:
        "Canonical dataset schemaVersion must be 1.0.0.",
      field: "schemaVersion",
    });
  }

  if (
    dataset.jurisdiction !== "INDIA" ||
    dataset.taxRegime !== "GST"
  ) {
    issues.push({
      severity: "ERROR",
      code: "INVALID_DATASET_SCOPE",
      message:
        "Canonical dataset must represent India GST.",
    });
  }

  if (
    !dataset.sourceDocumentChecksumSha256 ||
    !/^[a-f0-9]{64}$/iu.test(
      dataset.sourceDocumentChecksumSha256,
    )
  ) {
    issues.push({
      severity: "ERROR",
      code: "INVALID_DATASET_CHECKSUM",
      message:
        "Dataset source checksum must be a SHA-256 hex value.",
      field:
        "sourceDocumentChecksumSha256",
    });
  }

  dataset.records.forEach(
    (record, recordIndex) => {
      if (
        sourceRecordIds.has(
          record.sourceRecordId,
        )
      ) {
        issues.push(
          issue(
            record,
            recordIndex,
            "ERROR",
            "DUPLICATE_SOURCE_RECORD_ID",
            "sourceRecordId must be unique.",
            "sourceRecordId",
          ),
        );
      }

      sourceRecordIds.add(
        record.sourceRecordId,
      );

      const scheduleCode =
        record.schedule?.scheduleCode;
      const serialNumber =
        record.notification
          .notificationSerialNumber;

      if (
        scheduleCode &&
        serialNumber
      ) {
        const key =
          `${scheduleCode}|${serialNumber}`;

        if (
          scheduleSerialKeys.has(key)
        ) {
          issues.push(
            issue(
              record,
              recordIndex,
              "ERROR",
              "DUPLICATE_SCHEDULE_SERIAL",
              "Schedule and notification serial number must be unique.",
              "notification.notificationSerialNumber",
            ),
          );
        }

        scheduleSerialKeys.add(key);
      }

      if (
        record.jurisdiction !==
          "INDIA" ||
        record.taxRegime !== "GST"
      ) {
        issues.push(
          issue(
            record,
            recordIndex,
            "ERROR",
            "INVALID_RECORD_SCOPE",
            "Record must represent India GST.",
          ),
        );
      }

      if (
        record.sourceDocument
          .sourceFileChecksumSha256 !==
        dataset
          .sourceDocumentChecksumSha256
      ) {
        issues.push(
          issue(
            record,
            recordIndex,
            "ERROR",
            "SOURCE_CHECKSUM_MISMATCH",
            "Record source checksum must match the dataset checksum.",
            "sourceDocument.sourceFileChecksumSha256",
          ),
        );
      }

      if (
        !Number.isInteger(
          record.sourceDocument
            .sourcePage,
        ) ||
        record.sourceDocument
          .sourcePage < 1
      ) {
        issues.push(
          issue(
            record,
            recordIndex,
            "ERROR",
            "INVALID_SOURCE_PAGE",
            "Source page must be a positive integer.",
            "sourceDocument.sourcePage",
          ),
        );
      }

      if (
        record.sourceDocument
          .sourcePageEnd !== undefined &&
        record.sourceDocument
          .sourcePageEnd <
          record.sourceDocument
            .sourcePage
      ) {
        issues.push(
          issue(
            record,
            recordIndex,
            "ERROR",
            "INVALID_SOURCE_PAGE_RANGE",
            "Source page end cannot precede source page.",
            "sourceDocument.sourcePageEnd",
          ),
        );
      }

      if (
        !isIsoDate(
          record.notification
            .notificationDate,
        )
      ) {
        issues.push(
          issue(
            record,
            recordIndex,
            "ERROR",
            "INVALID_NOTIFICATION_DATE",
            "Notification date must use yyyy-MM-dd.",
            "notification.notificationDate",
          ),
        );
      }

      if (
        !isIsoDate(
          record.effectivePeriod
            .effectiveFrom,
        )
      ) {
        issues.push(
          issue(
            record,
            recordIndex,
            "ERROR",
            "INVALID_EFFECTIVE_FROM",
            "Effective-from date must use yyyy-MM-dd.",
            "effectivePeriod.effectiveFrom",
          ),
        );
      }

      const effectiveTo =
        record.effectivePeriod
          .effectiveTo;

      if (
        effectiveTo &&
        !isIsoDate(effectiveTo)
      ) {
        issues.push(
          issue(
            record,
            recordIndex,
            "ERROR",
            "INVALID_EFFECTIVE_TO",
            "Effective-to date must use yyyy-MM-dd.",
            "effectivePeriod.effectiveTo",
          ),
        );
      }

      const classification =
        record.classificationExpression
          .rawClassificationExpression
          .trim();

      if (!classification) {
        issues.push(
          issue(
            record,
            recordIndex,
            "ERROR",
            "CLASSIFICATION_EXPRESSION_REQUIRED",
            "Raw classification expression is required.",
            "classificationExpression.rawClassificationExpression",
          ),
        );
      }

      const description =
        record.notification
          .notificationEntryDescription
          .trim();

      if (!description) {
        issues.push(
          issue(
            record,
            recordIndex,
            "ERROR",
            "ENTRY_DESCRIPTION_REQUIRED",
            "Notification entry description is required.",
            "notification.notificationEntryDescription",
          ),
        );
      }

      if (
        !record.rawSourceText.trim()
      ) {
        issues.push(
          issue(
            record,
            recordIndex,
            "ERROR",
            "RAW_SOURCE_TEXT_REQUIRED",
            "Raw source text is required for legal provenance.",
            "rawSourceText",
          ),
        );
      }

      const treatment =
        record.legalTreatment;
      const total =
        treatment.totalGstRate;

      if (
        total === undefined ||
        total === null ||
        !Number.isFinite(total)
      ) {
        issues.push(
          issue(
            record,
            recordIndex,
            "ERROR",
            "TOTAL_GST_RATE_REQUIRED",
            "A finite total GST rate is required for this base-rate dataset.",
            "legalTreatment.totalGstRate",
          ),
        );
      } else {
        if (
          treatment.cgstRate !==
            undefined &&
          treatment.cgstRate !== null &&
          treatment.sgstRate !==
            undefined &&
          treatment.sgstRate !== null &&
          !near(
            treatment.cgstRate +
              treatment.sgstRate,
            total,
          )
        ) {
          issues.push(
            issue(
              record,
              recordIndex,
              "ERROR",
              "INTRA_STATE_COMPONENT_MISMATCH",
              "CGST plus SGST must equal total GST.",
              "legalTreatment",
            ),
          );
        }

        if (
          treatment.igstRate !==
            undefined &&
          treatment.igstRate !== null &&
          !near(
            treatment.igstRate,
            total,
          )
        ) {
          issues.push(
            issue(
              record,
              recordIndex,
              "ERROR",
              "INTER_STATE_COMPONENT_MISMATCH",
              "IGST must equal total GST.",
              "legalTreatment.igstRate",
            ),
          );
        }
      }

      if (
        scheduleCode &&
        scheduleCode in
          EXPECTED_COMPONENT_RATES
      ) {
        const expectedComponent =
          EXPECTED_COMPONENT_RATES[
            scheduleCode
          ];

        const statutoryRateText =
          record.schedule
            ?.statutoryRateText;
        const textRate =
          statutoryRateText
            ? Number.parseFloat(
                statutoryRateText,
              )
            : Number.NaN;

        if (
          expectedComponent !==
            undefined &&
          Number.isFinite(textRate) &&
          !near(
            textRate,
            expectedComponent,
          )
        ) {
          issues.push(
            issue(
              record,
              recordIndex,
              "ERROR",
              "SCHEDULE_RATE_TEXT_MISMATCH",
              "Schedule rate text does not match the statutory schedule.",
              "schedule.statutoryRateText",
            ),
          );
        }

        if (
          expectedComponent !==
            undefined &&
          total !== undefined &&
          total !== null &&
          !near(
            total,
            expectedComponent * 2,
          )
        ) {
          issues.push(
            issue(
              record,
              recordIndex,
              "ERROR",
              "SCHEDULE_TOTAL_RATE_MISMATCH",
              "Total GST rate does not match twice the Central Tax schedule rate.",
              "legalTreatment.totalGstRate",
            ),
          );
        }
      }

      if (
        record.extraction
          .manualReviewRequired
      ) {
        issues.push(
          issue(
            record,
            recordIndex,
            "WARNING",
            "MANUAL_REVIEW_REQUIRED",
            "Canonical source record remains subject to manual legal review.",
          ),
        );
      }

      if (
        !record.legalConditions
          .machineResolvable &&
        !record.extraction
          .manualReviewRequired
      ) {
        issues.push(
          issue(
            record,
            recordIndex,
            "WARNING",
            "NON_MACHINE_RESOLVABLE_NOT_FLAGGED",
            "Non-machine-resolvable legal conditions should require manual review.",
            "legalConditions.machineResolvable",
          ),
        );
      }
    },
  );

  return issues;
}
