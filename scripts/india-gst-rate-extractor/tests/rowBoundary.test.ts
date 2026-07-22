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
    width: text.length * 4,
    height: 10,
  };
}

const baseOptions = {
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
  "rejects serial numbers without a trailing period",
  () => {
    const pdf: PdfTextExtractionResult = {
      pageCount: 1,
      pages: [
        {
          pageNumber: 1,
          text: "",
          items: [
            item(
              "Schedule VI – 0.75%",
              270,
              350,
            ),
            item("1", 116, 303),
            item("7101", 177.7, 303),
            item("Pearls", 238.9, 303),
          ],
        },
      ],
    };

    const records =
      extractStatutoryRows(
        pdf,
        baseOptions,
      );

    assert.equal(records.length, 0);
  },
);

test(
  "moves description overflow out of numeric HSN text",
  () => {
    const pdf: PdfTextExtractionResult = {
      pageCount: 1,
      pages: [
        {
          pageNumber: 1,
          text: "",
          items: [
            item(
              "Schedule III – 20%",
              270,
              350,
            ),
            item("2.", 116, 303),
            item(
              "2202 91 00, 2202 99 90 Other",
              151,
              303,
            ),
            item(
              "non-alcoholic beverages",
              271,
              303,
            ),
          ],
        },
      ],
    };

    const records =
      extractStatutoryRows(
        pdf,
        baseOptions,
      );

    assert.equal(
      records[0]?.classificationExpression
        .rawClassificationExpression,
      "2202 91 00, 2202 99 90",
    );
    assert.equal(
      records[0]?.notification
        .notificationEntryDescription,
      "Other non-alcoholic beverages",
    );
  },
);

test(
  "keeps Any chapter and moves following text to description",
  () => {
    const pdf: PdfTextExtractionResult = {
      pageCount: 1,
      pages: [
        {
          pageNumber: 1,
          text: "",
          items: [
            item(
              "Schedule I – 2.5%",
              270,
              350,
            ),
            item("516.", 116, 303),
            item(
              "Any chapter Braille writers",
              151,
              303,
            ),
            item(
              "Biomass briquettes",
              271,
              303,
            ),
          ],
        },
      ],
    };

    const records =
      extractStatutoryRows(
        pdf,
        baseOptions,
      );

    assert.equal(
      records[0]?.classificationExpression
        .rawClassificationExpression,
      "Any chapter",
    );
    assert.equal(
      records[0]?.notification
        .notificationEntryDescription,
      "Braille writers Biomass briquettes",
    );
  },
);
