import assert from "node:assert/strict";
import test from "node:test";
import type {
  PdfTextExtractionResult,
  PdfTextItem,
} from "../src/extraction/pdfTextExtractor.js";
import {
  extractStatutoryRows,
} from "../src/extraction/statutoryRowExtractor.js";

function item(
  text: string,
  x: number,
  y: number,
): PdfTextItem {
  return {
    text,
    x,
    y,
    width: Math.max(1, text.length * 4),
    height: 10,
  };
}

const options = {
  sourceFile: "test.pdf",
  sourceFileChecksumSha256: "abc",
  sourceAuthority: "CBIC",
  sourceTier: "CBIC" as const,
  verificationStatus:
    "VERIFIED_OFFICIAL" as const,
  notificationNumber:
    "09/2025-Central Tax (Rate)",
  notificationDate: "2025-09-17",
  notificationType:
    "CENTRAL_TAX_RATE" as const,
  effectiveFrom: "2025-09-22",
  classificationSystem: "HSN" as const,
  extractorVersion: "test",
};

test(
  "extracts Schedule VI using its narrower description column",
  () => {
    const pdf: PdfTextExtractionResult = {
      pageCount: 1,
      pages: [{
        pageNumber: 55,
        text: "",
        items: [
          item(
            "Schedule VI – 0.75%",
            264.1,
            715.4,
          ),
          item("1.", 117.1, 638.3),
          item("7102", 177.7, 638.3),
          item(
            "Goods other than those specified against S. No. 1 in Schedule V",
            238.9,
            638.3,
          ),
          item("2.", 117.1, 627.1),
          item("7104", 177.7, 627.1),
          item(
            "Goods other than those specified against S. No. 3 in Schedule V",
            238.9,
            627.1,
          ),
        ],
      }],
    };

    const records =
      extractStatutoryRows(
        pdf,
        options,
      );

    assert.equal(records.length, 2);
    assert.equal(
      records[0]?.schedule?.scheduleCode,
      "SCHEDULE_VI",
    );
    assert.equal(
      records[0]?.classificationExpression
        .rawClassificationExpression,
      "7102",
    );
    assert.equal(
      records[0]?.notification
        .notificationEntryDescription,
      "Goods other than those specified against S. No. 1 in Schedule V",
    );
    assert.equal(
      records[0]?.legalTreatment
        .totalGstRate,
      1.5,
    );
  },
);

test(
  "does not treat an undotted number inside a description as a serial",
  () => {
    const pdf: PdfTextExtractionResult = {
      pageCount: 1,
      pages: [{
        pageNumber: 46,
        text: "",
        items: [
          item(
            "Schedule II – 9%",
            270,
            700,
          ),
          item("21.", 112.4, 650),
          item("8703", 138.8, 650),
          item(
            "Motor vehicles",
            258.8,
            650,
          ),
          item("22", 112.4, 630),
          item(
            "(CNG) driven motor vehicles",
            138.8,
            630,
          ),
          item(
            "Explanation",
            258.8,
            630,
          ),
          item("22.", 112.4, 600),
          item("8704", 138.8, 600),
          item(
            "Next legal row",
            258.8,
            600,
          ),
        ],
      }],
    };

    const records =
      extractStatutoryRows(
        pdf,
        options,
      );

    assert.equal(records.length, 2);
    assert.equal(
      records[0]?.notification
        .notificationSerialNumber,
      "21",
    );
    assert.match(
      records[0]?.notification
        .notificationEntryDescription ?? "",
      /CNG/u,
    );
    assert.equal(
      records[1]?.notification
        .notificationSerialNumber,
      "22",
    );
  },
);

test(
  "keeps Schedule III HSN and description in separate columns",
  () => {
    const pdf: PdfTextExtractionResult = {
      pageCount: 1,
      pages: [{
        pageNumber: 53,
        text: "",
        items: [
          item(
            "Schedule III– 20%",
            268.4,
            683,
          ),
          item("2.", 116, 597.2),
          item(
            "2202 91 00, 2202 99 90",
            138.8,
            597.2,
          ),
          item("Other", 258.8, 597.2),
          item(
            "non-alcoholic beverages [other than those specified in",
            286.5,
            597.2,
          ),
          item(
            "Schedule I of this notification]",
            258.8,
            584.8,
          ),
        ],
      }],
    };

    const records =
      extractStatutoryRows(
        pdf,
        options,
      );

    assert.equal(
      records[0]?.classificationExpression
        .rawClassificationExpression,
      "2202 91 00, 2202 99 90",
    );
    assert.equal(
      records[0]?.notification
        .notificationEntryDescription,
      "Other non-alcoholic beverages [other than those specified in Schedule I of this notification]",
    );
  },
);
