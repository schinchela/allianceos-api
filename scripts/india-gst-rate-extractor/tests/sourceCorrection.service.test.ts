import assert from "node:assert/strict";
import test from "node:test";
import type {
  IndiaGstStatutorySourceDataset,
  IndiaGstStatutorySourceRecord,
} from "../src/contracts/indiaGstStatutorySourceRecord.types.js";
import {
  applySourceCorrections,
} from "../src/corrections/sourceCorrection.service.js";
import {
  GST_09_2025_CTR_SOURCE_CORRECTIONS,
} from "../src/corrections/09-2025-CTR.sourceCorrections.js";

function record(
  serial: string,
  expression: string,
  description: string,
  page: number,
): IndiaGstStatutorySourceRecord {
  return {
    sourceRecordId:
      `source_${serial}`,
    jurisdiction: "INDIA",
    taxRegime: "GST",
    statutoryLayer:
      "BASE_GST_RATE",
    classificationSystem: "HSN",
    sourceDocument: {
      sourceFile: "test.pdf",
      sourceFileChecksumSha256:
        "abc",
      sourcePage: page,
      ...(serial === "516"
        ? {
            sourcePageEnd: 22,
          }
        : {}),
      sourceAuthority: "CBIC",
      sourceTier: "CBIC",
      verificationStatus:
        "UNVERIFIED",
    },
    notification: {
      notificationNumber:
        "09/2025-Central Tax (Rate)",
      notificationDate:
        "2025-09-17",
      notificationType:
        "CENTRAL_TAX_RATE",
      notificationSerialNumber:
        serial,
      notificationEntryDescription:
        description,
    },
    effectivePeriod: {
      effectiveFrom:
        "2025-09-22",
    },
    schedule: {
      scheduleCode:
        "SCHEDULE_I",
      scheduleName:
        "Schedule I",
      statutoryRateText: "2.5%",
    },
    classificationExpression: {
      rawClassificationExpression:
        expression,
      expressionType:
        expression
          .toLowerCase()
          .includes("any chapter")
          ? "ANY_CHAPTER"
          : "SINGLE_CODE",
      normalizedClassificationCodes:
        expression === "9804"
          ? ["9804"]
          : [],
      includedCodes:
        expression === "9804"
          ? ["9804"]
          : expression.startsWith("30")
          ? ["30"]
          : [],
      excludedCodes: [],
      descriptionRestriction:
        expression,
      unresolvedExpressionParts: [],
    },
    legalConditions: {
      requiredConditions: [],
      excludedConditions: [],
      machineResolvable: false,
    },
    legalTreatment: {
      rateEntryType:
        "STANDARD",
      taxability: "TAXABLE",
      totalGstRate: 5,
      cgstRate: 2.5,
      sgstRate: 2.5,
      igstRate: 5,
      reverseChargeApplicable:
        false,
    },
    extraction: {
      extractionMethod:
        "PDF_TEXT_LAYOUT",
      extractionConfidence: "LOW",
      extractedAt:
        "2026-07-15T00:00:00.000Z",
      extractorVersion: "test",
      manualReviewRequired: true,
      manualReviewReasons: [
        "Original review.",
      ],
    },
    rawSourceText:
      `${serial}. ${expression} ${description}`,
  };
}

function dataset():
  IndiaGstStatutorySourceDataset {
  return {
    schemaVersion: "1.0.0",
    datasetId: "canonical_1",
    jurisdiction: "INDIA",
    taxRegime: "GST",
    sourceDocumentName:
      "test.pdf",
    sourceDocumentChecksumSha256:
      "abc",
    generatedAt:
      "2026-07-15T00:00:00.000Z",
    generatorName: "test",
    generatorVersion: "test",
    records: [
      record(
        "226",
        "30 or any Chapter",
        "All Drugs and medicines broken reference",
        10,
      ),
      record(
        "514",
        "9804",
        "All drugs or medicines broken reference",
        21,
      ),
      record(
        "516",
        "Any chapter",
        "Biomass briquettes or solid bio fuel pellets List 1 wrongly merged",
        21,
      ),
    ],
  };
}

test(
  "applies exactly three verified source corrections",
  () => {
    const result =
      applySourceCorrections(
        dataset(),
        GST_09_2025_CTR_SOURCE_CORRECTIONS,
        "2026-07-15T01:00:00.000Z",
      );

    assert.equal(result.valid, true);
    assert.equal(
      result.appliedCorrectionCount,
      3,
    );
    assert.equal(
      result.errorCount,
      0,
    );

    const serial516 =
      result.correctedDataset.records.find(
        (item) =>
          item.notification
            .notificationSerialNumber ===
          "516",
      );

    assert.equal(
      serial516?.notification
        .notificationEntryDescription,
      "Biomass briquettes or solid bio fuel pellets",
    );
    assert.equal(
      serial516?.sourceDocument
        .sourcePageEnd,
      undefined,
    );
    assert.equal(
      serial516?.sourceDocument
        .verificationStatus,
      "MANUALLY_VERIFIED",
    );
  },
);

test(
  "does not write through an expectation mismatch",
  () => {
    const source = dataset();
    source.records[0]!.sourceDocument
      .sourcePage = 99;

    const result =
      applySourceCorrections(
        source,
        GST_09_2025_CTR_SOURCE_CORRECTIONS,
      );

    assert.equal(result.valid, false);
    assert.equal(
      result.errorCount,
      1,
    );
    assert.equal(
      result.appliedCorrectionCount,
      2,
    );
  },
);
