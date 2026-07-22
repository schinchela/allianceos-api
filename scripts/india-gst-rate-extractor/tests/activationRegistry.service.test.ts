import assert from "node:assert/strict";
import test from "node:test";
import type {
  IndiaGstActivationCandidate,
} from "../src/contracts/indiaGstReviewResolution.types.js";
import {
  activateCandidate,
  createEmptyActivationRegistry,
  rollbackActivation,
} from "../src/activation/activationRegistry.service.js";
import {
  validateActivationRegistry,
} from "../src/activation/activationRegistry.validator.js";

function candidate(
  id: string,
): IndiaGstActivationCandidate {
  return {
    activationCandidateId: id,
    candidateStatus:
      "ELIGIBLE_FOR_MANUAL_ACTIVATION",
    createdAt:
      "2026-07-15T00:00:00.000Z",
    sourceReviewQueueId:
      `${id}_queue`,
    sourceStagingDatasetId:
      `${id}_staging`,
    sourceDatasetId:
      `${id}_dataset`,
    sourceVersion: id,
    lawVersion:
      "CGST-ACT-2017",
    effectiveFrom:
      "2025-09-22",
    includedRecordCount: 1,
    automaticallyReadyCount: 1,
    manuallyApprovedCount: 0,
    excludedRecordCount: 0,
    blockedRecordCount: 0,
    activationBlocked: false,
    activationBlockReasons: [],
    records: [
      {
        stagingRecordId:
          `${id}_record`,
        idempotencyKey:
          `${id}_key`,
        status:
          "READY_FOR_ACTIVATION",
        automaticActivationAllowed:
          true,
        quarantineReasons: [],
        sourceDatasetId:
          `${id}_dataset`,
        sourceVersion: id,
        lawVersion:
          "CGST-ACT-2017",
        record: {
          classificationSystem:
            "HSN",
          classificationCode:
            "0101",
          matchScope: "HEADING",
          automaticActivationAllowed:
            true,
          rateEntryType: "STANDARD",
          taxability: "TAXABLE",
          totalGstRate: 5,
          reverseChargeApplicable:
            false,
          notificationNumber:
            "09/2025",
          notificationSerialNumber:
            "1",
          notificationEntryDescription:
            "Test goods",
          metadata: {
            sourceRecordId:
              `${id}_source`,
            sourceFile: "test.pdf",
            sourceFileChecksumSha256:
              "abc",
            sourcePage: 1,
            sourceAuthority: "CBIC",
            sourceTier: "CBIC",
            verificationStatus:
              "MANUALLY_VERIFIED",
            notificationType:
              "CENTRAL_TAX_RATE",
            statutoryLayer:
              "BASE_GST_RATE",
            rawClassificationExpression:
              "0101",
            normalizedClassificationCodes:
              ["0101"],
            includedCodes: ["0101"],
            excludedCodes: [],
            extractionMethod:
              "PDF_TEXT_LAYOUT",
            extractionConfidence:
              "HIGH",
            extractorVersion: "test",
            manualReviewRequired:
              false,
            manualReviewReasons: [],
            automaticActivationAllowed:
              true,
            expansionIndex: 0,
            expansionCount: 1,
            canonicalSourceFile:
              "test.json",
            canonicalSourceRecordIndex:
              0,
          },
        },
      },
    ],
    excludedReviewItems: [],
  };
}

const operator = {
  operatorId: "operator_1",
  operatorName: "Test Operator",
  reason: "Approved activation.",
};

test(
  "activates an eligible candidate",
  () => {
    const result =
      activateCandidate(
        createEmptyActivationRegistry(
          "2026-07-15T00:00:00.000Z",
        ),
        {
          candidate:
            candidate("candidate_1"),
          operator,
          activatedAt:
            "2026-07-15T01:00:00.000Z",
        },
      );

    assert.equal(result.valid, true);
    assert.equal(
      result.activated,
      true,
    );
    assert.equal(
      result.registry
        .activationCount,
      1,
    );
    assert.equal(
      validateActivationRegistry(
        result.registry,
      ).length,
      0,
    );
  },
);

test(
  "prevents duplicate activation",
  () => {
    const first =
      activateCandidate(
        createEmptyActivationRegistry(),
        {
          candidate:
            candidate("candidate_1"),
          operator,
        },
      );
    const second =
      activateCandidate(
        first.registry,
        {
          candidate:
            candidate("candidate_1"),
          operator,
        },
      );

    assert.equal(second.valid, false);
    assert.equal(
      second.activated,
      false,
    );
  },
);

test(
  "supersedes and rolls back to prior activation",
  () => {
    const first =
      activateCandidate(
        createEmptyActivationRegistry(),
        {
          candidate:
            candidate("candidate_1"),
          operator,
          activatedAt:
            "2026-07-15T01:00:00.000Z",
        },
      );
    const second =
      activateCandidate(
        first.registry,
        {
          candidate:
            candidate("candidate_2"),
          operator,
          activatedAt:
            "2026-07-15T02:00:00.000Z",
        },
      );

    assert.equal(second.valid, true);
    assert.equal(
      second.supersededActivationId,
      first.activationId,
    );

    const rollback =
      rollbackActivation(
        second.registry,
        {
          activationId:
            second.activationId!,
          operator: {
            operatorId:
              "operator_2",
            reason:
              "Rollback test.",
          },
          rolledBackAt:
            "2026-07-15T03:00:00.000Z",
        },
      );

    assert.equal(rollback.valid, true);
    assert.equal(
      rollback.restoredActivationId,
      first.activationId,
    );
    assert.equal(
      validateActivationRegistry(
        rollback.registry,
      ).length,
      0,
    );
  },
);
