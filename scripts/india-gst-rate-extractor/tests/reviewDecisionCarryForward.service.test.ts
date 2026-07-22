import assert from "node:assert/strict";
import test from "node:test";
import type {
  IndiaGstReviewQueue,
} from "../src/contracts/indiaGstReviewResolution.types.js";
import {
  carryForwardApprovedReviewDecisions,
} from "../src/review/reviewDecisionCarryForward.service.js";

function queue(
  id: string,
  status:
    | "PENDING_REVIEW"
    | "APPROVED"
    | "REJECTED",
  sourceRecordId: string,
): IndiaGstReviewQueue {
  return {
    reviewQueueId: id,
    reviewStatus:
      status === "PENDING_REVIEW"
        ? "OPEN"
        : "COMPLETE",
    createdAt:
      "2026-07-15T00:00:00.000Z",
    sourceStagingDatasetId:
      `${id}_staging`,
    sourceDatasetId:
      `${id}_dataset`,
    sourceVersion: id,
    lawVersion:
      "CGST-ACT-2017",
    totalReviewItemCount: 1,
    pendingReviewCount:
      status === "PENDING_REVIEW"
        ? 1
        : 0,
    approvedCount:
      status === "APPROVED"
        ? 1
        : 0,
    rejectedCount:
      status === "REJECTED"
        ? 1
        : 0,
    needsCorrectionCount: 0,
    items: [
      {
        reviewItemId:
          `${id}_item`,
        stagingRecordId:
          `${id}_stage`,
        idempotencyKey:
          `${id}_key`,
        sourceRecordId,
        status,
        reviewRequiredReasons: [
          "Review required.",
        ],
        anyChapterRule: false,
        stagedRecord: {
          stagingRecordId:
            `${id}_stage`,
          idempotencyKey:
            `${id}_key`,
          status: "QUARANTINED",
          automaticActivationAllowed:
            false,
          quarantineReasons: [
            "Review required.",
          ],
          sourceDatasetId:
            `${id}_dataset`,
          sourceVersion: id,
          lawVersion:
            "CGST-ACT-2017",
          record: {
            classificationSystem:
              "HSN",
            classificationCode:
              "0202",
            matchScope: "HEADING",
            automaticActivationAllowed:
              false,
            rateEntryType:
              "STANDARD",
            taxability: "TAXABLE",
            totalGstRate: 5,
            reverseChargeApplicable:
              false,
            notificationNumber:
              "09/2025",
            notificationSerialNumber:
              "2",
            notificationEntryDescription:
              "Test goods",
            metadata: {
              sourceRecordId,
              sourceFile:
                "test.pdf",
              sourceFileChecksumSha256:
                "abc",
              sourcePage: 1,
              sourceAuthority:
                "CBIC",
              sourceTier: "CBIC",
              verificationStatus:
                "MANUALLY_VERIFIED",
              notificationType:
                "CENTRAL_TAX_RATE",
              statutoryLayer:
                "BASE_GST_RATE",
              rawClassificationExpression:
                "0202",
              normalizedClassificationCodes:
                ["0202"],
              includedCodes: [
                "0202",
              ],
              excludedCodes: [],
              extractionMethod:
                "PDF_TEXT_LAYOUT",
              extractionConfidence:
                "HIGH",
              extractorVersion:
                "test",
              manualReviewRequired:
                true,
              manualReviewReasons: [
                "Review required.",
              ],
              automaticActivationAllowed:
                false,
              expansionIndex: 0,
              expansionCount: 1,
              canonicalSourceFile:
                "test.json",
              canonicalSourceRecordIndex:
                0,
            },
          },
        },
        auditHistory:
          status === "APPROVED"
            ? [
                {
                  eventId:
                    "event_1",
                  previousStatus:
                    "PENDING_REVIEW",
                  nextStatus:
                    "APPROVED",
                  reviewerId:
                    "reviewer_1",
                  reviewedAt:
                    "2026-07-15T01:00:00.000Z",
                  reason:
                    "Reviewed.",
                  legalNote:
                    "Apply conditions.",
                },
              ]
            : status === "REJECTED"
            ? [
                {
                  eventId:
                    "event_2",
                  previousStatus:
                    "PENDING_REVIEW",
                  nextStatus:
                    "REJECTED",
                  reviewerId:
                    "reviewer_1",
                  reviewedAt:
                    "2026-07-15T01:00:00.000Z",
                  reason:
                    "Rejected.",
                },
              ]
            : [],
      },
    ],
    sourceStagingDataset: {
      stagingDatasetId:
        `${id}_staging`,
      stagingStatus: "PREPARED",
      preparedAt:
        "2026-07-15T00:00:00.000Z",
      sourceDatasetId:
        `${id}_dataset`,
      sourceVersion: id,
      lawVersion:
        "CGST-ACT-2017",
      effectiveFrom:
        "2025-09-22",
      sourceChecksumSha256:
        "abc",
      normalizedRecordCount: 1,
      readyForActivationCount: 0,
      quarantinedCount: 1,
      duplicateCount: 0,
      rejectedCount: 0,
      activationBlocked: true,
      activationBlockReasons: [
        "Review required.",
      ],
      sourceDataset: {
        datasetId:
          `${id}_dataset`,
        sourceAuthority: "CBIC",
        sourceDocumentName:
          "test.pdf",
        sourceDocumentReference:
          "09/2025",
        sourceDocumentDate:
          "2025-09-17",
        sourceVersion: id,
        sourceUrl: "",
        checksumSha256: "abc",
        lawVersion:
          "CGST-ACT-2017",
        effectiveFrom:
          "2025-09-22",
        metadata: {
          schemaVersion: "1.0.0",
          canonicalDatasetId:
            "canonical",
          canonicalSourceFile:
            "canonical.json",
          canonicalSourceChecksumSha256:
            "abc",
          normalizedAt:
            "2026-07-15T00:00:00.000Z",
          normalizerName: "test",
          normalizerVersion:
            "test",
          sourceRecordCount: 1,
          normalizedRecordCount: 1,
          manualReviewRecordCount: 1,
        },
      },
    },
  };
}

test(
  "carries forward an unchanged prior approval",
  () => {
    const prior =
      queue(
        "prior",
        "APPROVED",
        "source_1",
      );
    const target =
      queue(
        "target",
        "PENDING_REVIEW",
        "source_1",
      );

    const result =
      carryForwardApprovedReviewDecisions(
        prior,
        target,
        {
          correctedSourceRecordIds: [],
          carriedForwardAt:
            "2026-07-15T02:00:00.000Z",
        },
      );

    assert.equal(result.valid, true);
    assert.equal(
      result.carriedForwardCount,
      1,
    );
    assert.equal(
      result.remainingPendingCount,
      0,
    );
    assert.equal(
      result.updatedQueue
        .approvedCount,
      1,
    );
  },
);

test(
  "does not carry a corrected source record",
  () => {
    const prior =
      queue(
        "prior",
        "APPROVED",
        "source_1",
      );
    const target =
      queue(
        "target",
        "PENDING_REVIEW",
        "source_1",
      );

    const result =
      carryForwardApprovedReviewDecisions(
        prior,
        target,
        {
          correctedSourceRecordIds: [
            "source_1",
          ],
        },
      );

    assert.equal(result.valid, true);
    assert.equal(
      result.carriedForwardCount,
      0,
    );
    assert.equal(
      result
        .skippedCorrectedRecordCount,
      1,
    );
    assert.equal(
      result.remainingPendingCount,
      1,
    );
  },
);
