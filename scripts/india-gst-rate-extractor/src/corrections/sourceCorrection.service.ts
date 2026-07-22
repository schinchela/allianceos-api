import { createHash } from "node:crypto";
import type {
  IndiaGstAppliedSourceCorrection,
  IndiaGstSourceCorrection,
  IndiaGstSourceCorrectionIssue,
  IndiaGstSourceCorrectionResult,
} from "../contracts/indiaGstSourceCorrection.types.js";
import type {
  IndiaGstStatutorySourceDataset,
  IndiaGstStatutorySourceRecord,
} from "../contracts/indiaGstStatutorySourceRecord.types.js";

function findMatches(
  dataset: IndiaGstStatutorySourceDataset,
  correction: IndiaGstSourceCorrection,
): IndiaGstStatutorySourceRecord[] {
  return dataset.records.filter(
    (record) =>
      record.schedule?.scheduleCode ===
        correction.selector
          .scheduleCode &&
      record.notification
        .notificationSerialNumber ===
        correction.selector
          .notificationSerialNumber &&
      (
        !correction.selector
          .sourceRecordId ||
        record.sourceRecordId ===
          correction.selector
            .sourceRecordId
      ),
  );
}

function checkExpectation(
  record: IndiaGstStatutorySourceRecord,
  correction: IndiaGstSourceCorrection,
): string[] {
  const errors: string[] = [];
  const expectation =
    correction.expectation;

  if (
    expectation
      .rawClassificationExpression &&
    record.classificationExpression
      .rawClassificationExpression !==
      expectation
        .rawClassificationExpression
  ) {
    errors.push(
      "raw classification expression does not match the correction expectation",
    );
  }

  if (
    expectation.descriptionContains &&
    !record.notification
      .notificationEntryDescription
      .includes(
        expectation.descriptionContains,
      )
  ) {
    errors.push(
      "notification description does not contain the expected text",
    );
  }

  if (
    expectation.sourcePage !==
      undefined &&
    record.sourceDocument.sourcePage !==
      expectation.sourcePage
  ) {
    errors.push(
      "source page does not match the correction expectation",
    );
  }

  return errors;
}

function applyPatch(
  record: IndiaGstStatutorySourceRecord,
  correction: IndiaGstSourceCorrection,
  correctedAt: string,
): IndiaGstStatutorySourceRecord {
  const patch = correction.patch;
  const priorMetadata =
    record.metadata ?? {};
  const priorNotes =
    record.extraction
      .extractionNotes ?? [];

  const sourceDocument = {
    ...record.sourceDocument,
    ...(patch.verificationStatus
      ? {
          verificationStatus:
            patch.verificationStatus,
        }
      : {}),
  };

  if (
    patch.sourcePageEnd === null
  ) {
    delete sourceDocument.sourcePageEnd;
  } else if (
    patch.sourcePageEnd !==
      undefined
  ) {
    sourceDocument.sourcePageEnd =
      patch.sourcePageEnd;
  }

  return {
    ...record,
    sourceDocument,
    notification: {
      ...record.notification,
      ...(patch
        .notificationEntryDescription !==
      undefined
        ? {
            notificationEntryDescription:
              patch
                .notificationEntryDescription,
          }
        : {}),
    },
    extraction: {
      ...record.extraction,
      ...(patch.extractionMethod
        ? {
            extractionMethod:
              patch.extractionMethod,
          }
        : {}),
      ...(patch.extractionConfidence
        ? {
            extractionConfidence:
              patch
                .extractionConfidence,
          }
        : {}),
      ...(patch
        .manualReviewRequired !==
      undefined
        ? {
            manualReviewRequired:
              patch
                .manualReviewRequired,
          }
        : {}),
      ...(patch.manualReviewReasons
        ? {
            manualReviewReasons:
              patch.manualReviewReasons,
          }
        : {}),
      extractionNotes: [
        ...priorNotes,
        ...(patch.extractionNotes ??
          []),
      ],
    },
    ...(patch.rawSourceText !==
    undefined
      ? {
          rawSourceText:
            patch.rawSourceText,
        }
      : {}),
    metadata: {
      ...priorMetadata,
      ...(patch.metadata ?? {}),
      sourceCorrection: {
        correctionId:
          correction.correctionId,
        correctedAt,
        authority:
          correction.authority,
        authorityReference:
          correction.authorityReference,
        reason: correction.reason,
      },
    },
  };
}

function correctedDatasetId(
  dataset: IndiaGstStatutorySourceDataset,
  corrections: IndiaGstSourceCorrection[],
): string {
  const digest = createHash("sha256")
    .update(
      [
        dataset.datasetId,
        ...corrections.map(
          (item) =>
            item.correctionId,
        ),
      ].join("|"),
      "utf8",
    )
    .digest("hex")
    .slice(0, 24);

  return `${dataset.datasetId}_corrected_${digest}`;
}

export function applySourceCorrections(
  dataset: IndiaGstStatutorySourceDataset,
  corrections: IndiaGstSourceCorrection[],
  correctedAt =
    new Date().toISOString(),
): IndiaGstSourceCorrectionResult {
  const issues:
    IndiaGstSourceCorrectionIssue[] =
      [];
  const records = [
    ...dataset.records,
  ];
  const appliedCorrections:
    IndiaGstAppliedSourceCorrection[] =
      [];

  for (const correction of corrections) {
    const matches =
      findMatches(
        {
          ...dataset,
          records,
        },
        correction,
      );

    if (matches.length !== 1) {
      issues.push({
        severity: "ERROR",
        code:
          "SOURCE_CORRECTION_TARGET_COUNT_INVALID",
        message:
          `Correction target matched ${matches.length} records; exactly one is required.`,
        correctionId:
          correction.correctionId,
      });
      continue;
    }

    const record = matches[0];

    if (!record) {
      continue;
    }

    const expectationErrors =
      checkExpectation(
        record,
        correction,
      );

    if (
      expectationErrors.length > 0
    ) {
      issues.push({
        severity: "ERROR",
        code:
          "SOURCE_CORRECTION_EXPECTATION_FAILED",
        message:
          expectationErrors.join("; "),
        correctionId:
          correction.correctionId,
        sourceRecordId:
          record.sourceRecordId,
      });
      continue;
    }

    const index =
      records.findIndex(
        (item) =>
          item.sourceRecordId ===
          record.sourceRecordId,
      );

    if (index < 0) {
      issues.push({
        severity: "ERROR",
        code:
          "SOURCE_CORRECTION_RECORD_INDEX_MISSING",
        message:
          "Correction target disappeared during processing.",
        correctionId:
          correction.correctionId,
        sourceRecordId:
          record.sourceRecordId,
      });
      continue;
    }

    const corrected = applyPatch(
      record,
      correction,
      correctedAt,
    );

    records[index] = corrected;

    const before:
      IndiaGstAppliedSourceCorrection["before"] =
      {
        notificationEntryDescription:
          record.notification
            .notificationEntryDescription,
        rawSourceText:
          record.rawSourceText,
        ...(record.sourceDocument
          .sourcePageEnd !== undefined
          ? {
              sourcePageEnd:
                record.sourceDocument
                  .sourcePageEnd,
            }
          : {}),
      };

    const after:
      IndiaGstAppliedSourceCorrection["after"] =
      {
        notificationEntryDescription:
          corrected.notification
            .notificationEntryDescription,
        rawSourceText:
          corrected.rawSourceText,
        ...(corrected.sourceDocument
          .sourcePageEnd !== undefined
          ? {
              sourcePageEnd:
                corrected.sourceDocument
                  .sourcePageEnd,
            }
          : {}),
      };

    appliedCorrections.push({
      correctionId:
        correction.correctionId,
      sourceRecordId:
        record.sourceRecordId,
      scheduleCode:
        correction.selector
          .scheduleCode,
      notificationSerialNumber:
        correction.selector
          .notificationSerialNumber,
      before,
      after,
    });
  }

  const errorCount =
    issues.filter(
      (issue) =>
        issue.severity === "ERROR",
    ).length;
  const warningCount =
    issues.filter(
      (issue) =>
        issue.severity ===
        "WARNING",
    ).length;
  const nextDatasetId =
    correctedDatasetId(
      dataset,
      corrections,
    );

  const correctedDataset:
    IndiaGstStatutorySourceDataset =
    {
      ...dataset,
      datasetId: nextDatasetId,
      generatedAt: correctedAt,
      generatorName:
        `${dataset.generatorName}+source-correction`,
      records,
      metadata: {
        ...(dataset.metadata ?? {}),
        supersedesDatasetId:
          dataset.datasetId,
        correctionAppliedAt:
          correctedAt,
        appliedCorrectionIds:
          appliedCorrections.map(
            (item) =>
              item.correctionId,
          ),
      },
    };

  return {
    valid: errorCount === 0,
    sourceDatasetId:
      dataset.datasetId,
    correctedDatasetId:
      nextDatasetId,
    sourceRecordCount:
      dataset.records.length,
    appliedCorrectionCount:
      appliedCorrections.length,
    unchangedRecordCount:
      dataset.records.length -
      appliedCorrections.length,
    errorCount,
    warningCount,
    issues,
    appliedCorrections,
    correctedDataset,
  };
}
