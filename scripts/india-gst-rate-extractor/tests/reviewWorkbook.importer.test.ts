import assert from "node:assert/strict";
import {
  mkdtemp,
  rm,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import ExcelJS from "exceljs";
import type {
  IndiaGstReviewQueue,
} from "../src/contracts/indiaGstReviewResolution.types.js";
import type {
  IndiaGstStagingImportDataset,
} from "../src/contracts/indiaGstStagingImport.types.js";
import type {
  IndiaGstNormalizedImportRecord,
} from "../src/contracts/indiaGstNormalizedImportRecord.types.js";
import { buildReviewQueue } from "../src/review/reviewQueue.builder.js";
import { exportReviewWorkbench } from "../src/workbench/reviewWorkbook.exporter.js";
import { importReviewWorkbook } from "../src/workbench/reviewWorkbook.importer.js";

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

function queue(
  wildcard = false,
): IndiaGstReviewQueue {
  const record =
    normalizedRecord(wildcard);
  const staging:
    IndiaGstStagingImportDataset = {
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

  return buildReviewQueue(staging);
}

test(
  "exports and imports one valid approval",
  async () => {
    const directory =
      await mkdtemp(
        join(
          tmpdir(),
          "gst-review-",
        ),
      );

    try {
      const workbookPath =
        join(
          directory,
          "review.xlsx",
        );
      const sourceQueue =
        queue(false);

      await exportReviewWorkbench(
        sourceQueue,
        workbookPath,
      );

      const workbook =
        new ExcelJS.Workbook();
      await workbook.xlsx.readFile(
        workbookPath,
      );
      const sheet =
        workbook.getWorksheet(
          "Review Workbench",
        )!;

      sheet.getCell("T3").value =
        "APPROVED";
      sheet.getCell("U3").value =
        "reviewer_1";
      sheet.getCell("V3").value =
        "2026-07-15T01:00:00.000Z";
      sheet.getCell("W3").value =
        "Verified with official notification.";

      await workbook.xlsx.writeFile(
        workbookPath,
      );

      const result =
        await importReviewWorkbook(
          sourceQueue,
          workbookPath,
        );

      assert.equal(
        result.valid,
        true,
      );
      assert.equal(
        result.appliedDecisionCount,
        1,
      );
      assert.equal(
        result.updatedQueue
          .approvedCount,
        1,
      );
    } finally {
      await rm(directory, {
        recursive: true,
        force: true,
      });
    }
  },
);

test(
  "rejects Any Chapter approval without legal note",
  async () => {
    const directory =
      await mkdtemp(
        join(
          tmpdir(),
          "gst-review-",
        ),
      );

    try {
      const workbookPath =
        join(
          directory,
          "review.xlsx",
        );
      const sourceQueue =
        queue(true);

      await exportReviewWorkbench(
        sourceQueue,
        workbookPath,
      );

      const workbook =
        new ExcelJS.Workbook();
      await workbook.xlsx.readFile(
        workbookPath,
      );
      const sheet =
        workbook.getWorksheet(
          "Review Workbench",
        )!;

      sheet.getCell("T3").value =
        "APPROVED";
      sheet.getCell("U3").value =
        "reviewer_1";
      sheet.getCell("V3").value =
        "2026-07-15T01:00:00.000Z";
      sheet.getCell("W3").value =
        "Reviewed.";

      await workbook.xlsx.writeFile(
        workbookPath,
      );

      const result =
        await importReviewWorkbook(
          sourceQueue,
          workbookPath,
        );

      assert.equal(
        result.valid,
        false,
      );
      assert.equal(
        result.appliedDecisionCount,
        0,
      );
      assert.equal(
        result.updatedQueue
          .pendingReviewCount,
        1,
      );
    } finally {
      await rm(directory, {
        recursive: true,
        force: true,
      });
    }
  },
);

test(
  "accepts a numeric Excel date serial in Reviewed At",
  async () => {
    const directory =
      await mkdtemp(
        join(
          tmpdir(),
          "gst-review-",
        ),
      );

    try {
      const workbookPath =
        join(
          directory,
          "review.xlsx",
        );
      const sourceQueue =
        queue(false);

      await exportReviewWorkbench(
        sourceQueue,
        workbookPath,
      );

      const workbook =
        new ExcelJS.Workbook();
      await workbook.xlsx.readFile(
        workbookPath,
      );
      const sheet =
        workbook.getWorksheet(
          "Review Workbench",
        )!;

      sheet.getCell("T3").value =
        "APPROVED";
      sheet.getCell("U3").value =
        "reviewer_1";
      sheet.getCell("V3").value =
        45853.25;
      sheet.getCell("W3").value =
        "Verified with official notification.";

      await workbook.xlsx.writeFile(
        workbookPath,
      );

      const result =
        await importReviewWorkbook(
          sourceQueue,
          workbookPath,
        );

      assert.equal(
        result.valid,
        true,
      );
      assert.equal(
        result.appliedDecisionCount,
        1,
      );
      assert.equal(
        result.updatedQueue
          .approvedCount,
        1,
      );
    } finally {
      await rm(directory, {
        recursive: true,
        force: true,
      });
    }
  },
);

test(
  "accepts DD/MM/YYYY locale text in Reviewed At",
  async () => {
    const directory =
      await mkdtemp(
        join(
          tmpdir(),
          "gst-review-",
        ),
      );

    try {
      const workbookPath =
        join(
          directory,
          "review.xlsx",
        );
      const sourceQueue =
        queue(false);

      await exportReviewWorkbench(
        sourceQueue,
        workbookPath,
      );

      const workbook =
        new ExcelJS.Workbook();
      await workbook.xlsx.readFile(
        workbookPath,
      );
      const sheet =
        workbook.getWorksheet(
          "Review Workbench",
        )!;

      sheet.getCell("T3").value =
        "APPROVED";
      sheet.getCell("U3").value =
        "reviewer_1";
      sheet.getCell("V3").value =
        "15/07/2026 03:20:45";
      sheet.getCell("W3").value =
        "Verified with official notification.";

      await workbook.xlsx.writeFile(
        workbookPath,
      );

      const result =
        await importReviewWorkbook(
          sourceQueue,
          workbookPath,
        );

      assert.equal(
        result.valid,
        true,
      );
      assert.equal(
        result.appliedDecisionCount,
        1,
      );
      assert.equal(
        result.updatedQueue
          .approvedCount,
        1,
      );
    } finally {
      await rm(directory, {
        recursive: true,
        force: true,
      });
    }
  },
);

test(
  "accepts DD-MM-YYYY locale text in Reviewed At",
  async () => {
    const directory =
      await mkdtemp(
        join(
          tmpdir(),
          "gst-review-",
        ),
      );

    try {
      const workbookPath =
        join(
          directory,
          "review.xlsx",
        );
      const sourceQueue =
        queue(false);

      await exportReviewWorkbench(
        sourceQueue,
        workbookPath,
      );

      const workbook =
        new ExcelJS.Workbook();
      await workbook.xlsx.readFile(
        workbookPath,
      );
      const sheet =
        workbook.getWorksheet(
          "Review Workbench",
        )!;

      sheet.getCell("T3").value =
        "APPROVED";
      sheet.getCell("U3").value =
        "reviewer_1";
      sheet.getCell("V3").value =
        "15-07-2026 03:20";
      sheet.getCell("W3").value =
        "Verified with official notification.";

      await workbook.xlsx.writeFile(
        workbookPath,
      );

      const result =
        await importReviewWorkbook(
          sourceQueue,
          workbookPath,
        );

      assert.equal(
        result.valid,
        true,
      );
      assert.equal(
        result.appliedDecisionCount,
        1,
      );
    } finally {
      await rm(directory, {
        recursive: true,
        force: true,
      });
    }
  },
);

