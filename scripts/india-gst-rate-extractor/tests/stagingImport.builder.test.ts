import assert from "node:assert/strict";
import test from "node:test";
import type {
  IndiaGstNormalizedImportDataset,
  IndiaGstNormalizedImportRecord,
} from "../src/contracts/indiaGstNormalizedImportRecord.types.js";
import { buildGuardedStagingImport } from "../src/staging/stagingImport.builder.js";
import { validateStagingImportDataset } from "../src/validation/stagingImport.validator.js";

function record(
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
    notificationSerialNumber: "1",
    notificationEntryDescription:
      "Test goods",
    effectiveFrom: "2025-09-22",
    metadata: {
      sourceRecordId: "source_1",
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
        "PDF_TEXT_LAYOUT",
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

function dataset(
  records: IndiaGstNormalizedImportRecord[],
): IndiaGstNormalizedImportDataset {
  return {
    datasetId: "dataset_1",
    sourceAuthority: "CBIC",
    sourceDocumentName: "test.pdf",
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
    records,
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
      sourceRecordCount:
        records.length,
      normalizedRecordCount:
        records.length,
      manualReviewRecordCount:
        records.filter(
          (item) =>
            item.metadata
              .manualReviewRequired,
        ).length,
    },
  };
}

test(
  "stages safe records as ready",
  () => {
    const result =
      buildGuardedStagingImport(
        dataset([record()]),
        "2026-07-15T00:00:00.000Z",
      );

    assert.equal(result.valid, true);
    assert.equal(
      result.stagingDataset
        .readyForActivationCount,
      1,
    );
    assert.equal(
      result.stagingDataset
        .quarantinedCount,
      0,
    );
    assert.equal(
      result.stagingDataset.records[0]
        ?.status,
      "READY_FOR_ACTIVATION",
    );
  },
);

test(
  "quarantines review-required records",
  () => {
    const reviewRecord =
      record({
        automaticActivationAllowed:
          false,
        metadata: {
          ...record().metadata,
          manualReviewRequired: true,
          manualReviewReasons: [
            "Legal review required.",
          ],
          automaticActivationAllowed:
            false,
        },
      });

    const result =
      buildGuardedStagingImport(
        dataset([reviewRecord]),
      );

    assert.equal(
      result.stagingDataset
        .quarantinedCount,
      1,
    );
    assert.equal(
      result.stagingDataset.records[0]
        ?.status,
      "QUARANTINED",
    );
    assert.equal(
      result.stagingDataset
        .activationBlocked,
      true,
    );
  },
);

test(
  "always quarantines Any Chapter records",
  () => {
    const wildcard =
      record({
        classificationCode: "*",
        matchScope: "ANY_CHAPTER",
        automaticActivationAllowed:
          false,
        metadata: {
          ...record().metadata,
          rawClassificationExpression:
            "Any Chapter",
          normalizedClassificationCodes:
            [],
          includedCodes: [],
          manualReviewRequired: true,
          manualReviewReasons: [
            "Any Chapter rule.",
          ],
          automaticActivationAllowed:
            false,
        },
      });

    const result =
      buildGuardedStagingImport(
        dataset([wildcard]),
      );

    assert.equal(
      result.stagingDataset.records[0]
        ?.status,
      "QUARANTINED",
    );

    assert.equal(
      validateStagingImportDataset(
        result.stagingDataset,
      ).length,
      0,
    );
  },
);

test(
  "skips exact duplicates idempotently",
  () => {
    const same = record();
    const result =
      buildGuardedStagingImport(
        dataset([same, same]),
      );

    assert.equal(
      result.stagingDataset.records
        .length,
      1,
    );
    assert.equal(
      result.stagingDataset
        .duplicateCount,
      1,
    );
    assert.equal(
      result.stagingDataset
        .rejectedCount,
      0,
    );
  },
);
