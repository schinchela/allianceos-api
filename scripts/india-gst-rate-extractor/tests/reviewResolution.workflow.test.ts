import assert from "node:assert/strict";
import test from "node:test";
import type {
  IndiaGstNormalizedImportRecord,
} from "../src/contracts/indiaGstNormalizedImportRecord.types.js";
import type {
  IndiaGstStagingImportDataset,
} from "../src/contracts/indiaGstStagingImport.types.js";
import { buildReviewQueue } from "../src/review/reviewQueue.builder.js";
import { applyReviewDecision } from "../src/review/reviewDecision.service.js";
import { buildActivationCandidate } from "../src/review/activationCandidate.builder.js";
import {
  validateActivationCandidate,
  validateReviewQueue,
} from "../src/validation/reviewResolution.validator.js";

function normalizedRecord(
  wildcard = false,
): IndiaGstNormalizedImportRecord {
  return {
    classificationSystem: "HSN",
    classificationCode:
      wildcard ? "*" : "0101",
    matchScope:
      wildcard
        ? "ANY_CHAPTER"
        : "HEADING",
    automaticActivationAllowed:
      false,
    rateEntryType: "STANDARD",
    taxability: "TAXABLE",
    totalGstRate: 5,
    cgstRate: 2.5,
    sgstRate: 2.5,
    igstRate: 5,
    reverseChargeApplicable: false,
    notificationNumber: "09/2025",
    notificationSerialNumber: "1",
    notificationEntryDescription:
      wildcard
        ? "Specified goods"
        : "Test goods",
    metadata: {
      sourceRecordId:
        wildcard
          ? "source_wild"
          : "source_review",
      sourceFile: "test.pdf",
      sourceFileChecksumSha256:
        "abc",
      sourcePage: 1,
      sourceAuthority: "CBIC",
      sourceTier: "CBIC",
      verificationStatus:
        "VERIFIED_OFFICIAL",
      notificationType:
        "CENTRAL_TAX_RATE",
      statutoryLayer:
        "BASE_GST_RATE",
      rawClassificationExpression:
        wildcard
          ? "Any Chapter"
          : "0101",
      normalizedClassificationCodes:
        wildcard ? [] : ["0101"],
      includedCodes:
        wildcard ? [] : ["0101"],
      excludedCodes: [],
      extractionMethod:
        "PDF_TEXT_LAYOUT",
      extractionConfidence: "HIGH",
      extractorVersion: "test",
      manualReviewRequired: true,
      manualReviewReasons: [
        "Legal review required.",
      ],
      automaticActivationAllowed:
        false,
      expansionIndex: 0,
      expansionCount: 1,
      canonicalSourceFile:
        "test.json",
      canonicalSourceRecordIndex: 0,
    },
  };
}

function staging(
  wildcard = false,
): IndiaGstStagingImportDataset {
  const record =
    normalizedRecord(wildcard);

  return {
    stagingDatasetId:
      "staging_1",
    stagingStatus: "PREPARED",
    preparedAt:
      "2026-07-15T00:00:00.000Z",
    sourceDatasetId:
      "dataset_1",
    sourceVersion:
      "09-2025-CTR",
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
      "1 staged records remain quarantined.",
    ],
    records: [
      {
        stagingRecordId:
          "stage_1",
        idempotencyKey:
          "key_1",
        status: "QUARANTINED",
        automaticActivationAllowed:
          false,
        quarantineReasons: [
          "Legal review required.",
        ],
        sourceDatasetId:
          "dataset_1",
        sourceVersion:
          "09-2025-CTR",
        lawVersion:
          "CGST-ACT-2017",
        record,
      },
    ],
    sourceDataset: {
      datasetId: "dataset_1",
      sourceAuthority: "CBIC",
      sourceDocumentName:
        "test.pdf",
      sourceDocumentReference:
        "09/2025",
      sourceDocumentDate:
        "2025-09-17",
      sourceVersion:
        "09-2025-CTR",
      sourceUrl: "",
      checksumSha256: "abc",
      lawVersion:
        "CGST-ACT-2017",
      effectiveFrom:
        "2025-09-22",
      metadata: {
        schemaVersion: "1.0.0",
        canonicalDatasetId:
          "canonical_1",
        canonicalSourceFile:
          "canonical.json",
        canonicalSourceChecksumSha256:
          "abc",
        normalizedAt:
          "2026-07-15T00:00:00.000Z",
        normalizerName: "test",
        normalizerVersion: "test",
        sourceRecordCount: 1,
        normalizedRecordCount: 1,
        manualReviewRecordCount: 1,
      },
    },
  };
}

test(
  "creates a review queue from quarantined records",
  () => {
    const queue =
      buildReviewQueue(staging());

    assert.equal(
      queue.totalReviewItemCount,
      1,
    );
    assert.equal(
      queue.pendingReviewCount,
      1,
    );
    assert.equal(
      validateReviewQueue(queue).length,
      0,
    );
  },
);

test(
  "applies one immutable approval decision",
  () => {
    const queue =
      buildReviewQueue(staging());

    const reviewed =
      applyReviewDecision(queue, {
        reviewItemId:
          queue.items[0]!
            .reviewItemId,
        decision: "APPROVED",
        reviewerId:
          "reviewer_1",
        reviewedAt:
          "2026-07-15T01:00:00.000Z",
        reason:
          "Matched official notification.",
      });

    assert.equal(
      reviewed.approvedCount,
      1,
    );
    assert.equal(
      reviewed.items[0]
        ?.auditHistory.length,
      1,
    );

    assert.throws(() =>
      applyReviewDecision(
        reviewed,
        {
          reviewItemId:
            reviewed.items[0]!
              .reviewItemId,
          decision: "REJECTED",
          reviewerId:
            "reviewer_2",
          reviewedAt:
            "2026-07-15T02:00:00.000Z",
          reason:
            "Second decision.",
        },
      ),
    );
  },
);

test(
  "requires legal note to approve Any Chapter",
  () => {
    const queue =
      buildReviewQueue(
        staging(true),
      );

    assert.throws(() =>
      applyReviewDecision(
        queue,
        {
          reviewItemId:
            queue.items[0]!
              .reviewItemId,
          decision: "APPROVED",
          reviewerId:
            "reviewer_1",
          reviewedAt:
            "2026-07-15T01:00:00.000Z",
          reason:
            "Reviewed.",
        },
      ),
    );
  },
);

test(
  "builds a manually eligible candidate after approval",
  () => {
    const source =
      staging(true);
    const queue =
      buildReviewQueue(source);

    const reviewed =
      applyReviewDecision(queue, {
        reviewItemId:
          queue.items[0]!
            .reviewItemId,
        decision: "APPROVED",
        reviewerId:
          "reviewer_1",
        reviewedAt:
          "2026-07-15T01:00:00.000Z",
        reason:
          "Official notification verified.",
        legalNote:
          "Description and statutory conditions must be evaluated before matching.",
      });

    const candidate =
      buildActivationCandidate(
        source,
        reviewed,
      );

    assert.equal(
      candidate.activationBlocked,
      false,
    );
    assert.equal(
      candidate.candidateStatus,
      "ELIGIBLE_FOR_MANUAL_ACTIVATION",
    );
    assert.equal(
      candidate.records[0]
        ?.automaticActivationAllowed,
      false,
    );
    assert.equal(
      validateActivationCandidate(
        candidate,
      ).length,
      0,
    );
  },
);
