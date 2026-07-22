import assert from "node:assert/strict";
import test from "node:test";
import type {
  IndiaGstNormalizedImportDataset,
  IndiaGstNormalizedImportRecord,
} from "../src/contracts/indiaGstNormalizedImportRecord.types.js";
import {
  validateNormalizedImportDataset,
} from "../src/validation/normalizedImport.validator.js";

function baseRecord(
  overrides:
    Partial<IndiaGstNormalizedImportRecord> =
      {},
): IndiaGstNormalizedImportRecord {
  return {
    classificationSystem: "HSN",
    classificationCode: "0101",
    matchScope: "HEADING",
    automaticActivationAllowed: true,
    rateEntryType: "STANDARD",
    taxability: "TAXABLE",
    totalGstRate: 5,
    cgstRate: 2.5,
    sgstRate: 2.5,
    igstRate: 5,
    reverseChargeApplicable: false,
    notificationNumber: "09/2025",
    notificationEntryDescription:
      "Test goods",
    metadata: {
      sourceRecordId: "r1",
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
        "0101",
      normalizedClassificationCodes:
        ["0101"],
      includedCodes: ["0101"],
      excludedCodes: [],
      extractionMethod:
        "PDF_TEXT_TABLE",
      extractionConfidence: "HIGH",
      extractorVersion: "test",
      manualReviewRequired: false,
      manualReviewReasons: [],
      automaticActivationAllowed: true,
      expansionIndex: 0,
      expansionCount: 1,
      canonicalSourceFile:
        "test.json",
      canonicalSourceRecordIndex: 0,
    },
    ...overrides,
  };
}

function datasetWith(
  records:
    IndiaGstNormalizedImportRecord[],
): IndiaGstNormalizedImportDataset {
  return {
    datasetId: "test",
    sourceAuthority: "CBIC",
    sourceDocumentName: "test.pdf",
    sourceDocumentReference:
      "09/2025",
    sourceDocumentDate:
      "2025-09-17",
    sourceVersion: "test",
    sourceUrl: "",
    checksumSha256: "abc",
    lawVersion: "GST-2017",
    effectiveFrom: "2025-09-22",
    records,
    metadata: {
      schemaVersion: "1.0.0",
      canonicalDatasetId:
        "canonical",
      canonicalSourceFile:
        "test.json",
      canonicalSourceChecksumSha256:
        "abc",
      normalizedAt:
        "2026-07-15T00:00:00.000Z",
      normalizerName: "test",
      normalizerVersion: "test",
      sourceRecordCount:
        records.length,
      normalizedRecordCount:
        records.length,
      manualReviewRecordCount:
        records.filter(
          (record) =>
            record.metadata
              .manualReviewRequired,
        ).length,
    },
  };
}

test(
  "accepts valid GST component arithmetic",
  () => {
    assert.deepEqual(
      validateNormalizedImportDataset(
        datasetWith([
          baseRecord(),
        ]),
      ),
      [],
    );
  },
);

test(
  "accepts a safely locked Any Chapter record",
  () => {
    const wildcard =
      baseRecord({
        classificationCode: "*",
        matchScope: "ANY_CHAPTER",
        automaticActivationAllowed:
          false,
        notificationEntryDescription:
          "Permanent transfer of Intellectual Property right",
        metadata: {
          ...baseRecord().metadata,
          rawClassificationExpression:
            "Any Chapter",
          normalizedClassificationCodes:
            [],
          includedCodes: [],
          manualReviewRequired: true,
          manualReviewReasons: [
            "Any Chapter wildcard rules require explicit legal review and description/condition matching.",
          ],
          automaticActivationAllowed:
            false,
        },
      });

    const issues =
      validateNormalizedImportDataset(
        datasetWith([wildcard]),
      );

    assert.equal(
      issues.some(
        (issue) =>
          issue.severity ===
          "ERROR",
      ),
      false,
    );

    assert.equal(
      issues.some(
        (issue) =>
          issue.code ===
          "MANUAL_REVIEW_REQUIRED",
      ),
      true,
    );
  },
);

test(
  "rejects an automatically activatable Any Chapter record",
  () => {
    const wildcard =
      baseRecord({
        classificationCode: "*",
        matchScope: "ANY_CHAPTER",
        automaticActivationAllowed:
          true,
        metadata: {
          ...baseRecord().metadata,
          rawClassificationExpression:
            "Any Chapter",
          normalizedClassificationCodes:
            [],
          includedCodes: [],
          manualReviewRequired: true,
          manualReviewReasons: [
            "Manual review required.",
          ],
          automaticActivationAllowed:
            true,
        },
      });

    const issues =
      validateNormalizedImportDataset(
        datasetWith([wildcard]),
      );

    assert.equal(
      issues.some(
        (issue) =>
          issue.code ===
          "ANY_CHAPTER_AUTO_ACTIVATION_FORBIDDEN",
      ),
      true,
    );
  },
);

test(
  "allows the same HSN in different statutory schedules",
  () => {
    const scheduleV =
      baseRecord({
        classificationCode: "7102",
        matchScope: "HEADING",
        totalGstRate: 0.25,
        cgstRate: 0.125,
        sgstRate: 0.125,
        igstRate: 0.25,
        scheduleCode: "SCHEDULE_V",
        scheduleName: "Schedule V",
        notificationSerialNumber: "1",
        notificationEntryDescription:
          "Rough diamonds or simply sawn diamonds",
      });

    const scheduleVI =
      baseRecord({
        classificationCode: "7102",
        matchScope: "HEADING",
        totalGstRate: 1.5,
        cgstRate: 0.75,
        sgstRate: 0.75,
        igstRate: 1.5,
        scheduleCode: "SCHEDULE_VI",
        scheduleName: "Schedule VI",
        notificationSerialNumber: "1",
        notificationEntryDescription:
          "Goods other than those specified against S. No. 1 in Schedule V",
        metadata: {
          ...baseRecord().metadata,
          sourceRecordId: "r2",
          canonicalSourceRecordIndex: 1,
        },
      });

    const issues =
      validateNormalizedImportDataset(
        datasetWith([
          scheduleV,
          scheduleVI,
        ]),
      );

    assert.equal(
      issues.some(
        (issue) =>
          issue.code ===
          "DUPLICATE_NORMALIZED_KEY",
      ),
      false,
    );
  },
);

