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

test(
  "extracts geometry-based rows and continuations",
  () => {
    const pdf:
      PdfTextExtractionResult = {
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
            item("1.", 116, 303),
            item(
              "0101 21 00, 0101 29",
              151,
              303,
            ),
            item(
              "Live horses",
              271,
              303,
            ),
            item("2.", 116, 292),
            item(
              "0202, 0203, 0204, 0205,",
              151,
              292,
            ),
            item(
              "All goods, other than fresh or chilled,",
              271,
              292,
            ),
            item(
              "0206, 0207, 0208, 0209,",
              151,
              281,
            ),
            item("0210", 151, 270),
            item(
              "pre-packaged and labelled",
              271,
              281,
            ),
          ],
        },
      ],
    };

    const records =
      extractStatutoryRows(pdf, {
        sourceFile: "test.pdf",
        sourceFileChecksumSha256:
          "abc",
        sourceAuthority: "CBIC",
        sourceTier: "CBIC",
        verificationStatus:
          "VERIFIED_OFFICIAL",
        notificationNumber:
          "09/2025-Central Tax (Rate)",
        notificationDate:
          "2025-09-17",
        notificationType:
          "CENTRAL_TAX_RATE",
        effectiveFrom:
          "2025-09-22",
        classificationSystem: "HSN",
        extractorVersion: "test",
      });

    assert.equal(records.length, 2);
    assert.equal(
      records[0]?.notification
        .notificationSerialNumber,
      "1",
    );
    assert.equal(
      records[0]?.classificationExpression
        .rawClassificationExpression,
      "0101 21 00, 0101 29",
    );
    assert.equal(
      records[0]?.legalTreatment
        .totalGstRate,
      5,
    );
    assert.equal(
      records[0]?.legalTreatment.cgstRate,
      2.5,
    );
    assert.equal(
      records[1]?.classificationExpression
        .rawClassificationExpression,
      "0202, 0203, 0204, 0205, 0206, 0207, 0208, 0209, 0210",
    );
    assert.equal(
      records[1]?.notification
        .notificationEntryDescription,
      "All goods, other than fresh or chilled, pre-packaged and labelled",
    );
  },
);

test(
  "carries a description continuation across pages",
  () => {
    const pdf:
      PdfTextExtractionResult = {
      pageCount: 2,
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
            item("9.", 116, 72),
            item("0408", 151, 72),
            item(
              "Birds' eggs, not in shell,",
              271,
              72,
            ),
          ],
        },
        {
          pageNumber: 2,
          text: "",
          items: [
            item(
              "and egg yolks",
              271,
              715,
            ),
            item("10.", 116, 690),
            item("0409", 151, 690),
            item(
              "Natural honey",
              271,
              690,
            ),
          ],
        },
      ],
    };

    const records =
      extractStatutoryRows(pdf, {
        sourceFile: "test.pdf",
        sourceFileChecksumSha256:
          "abc",
        sourceAuthority: "CBIC",
        sourceTier: "CBIC",
        verificationStatus:
          "VERIFIED_OFFICIAL",
        notificationNumber:
          "09/2025-Central Tax (Rate)",
        notificationDate:
          "2025-09-17",
        notificationType:
          "CENTRAL_TAX_RATE",
        effectiveFrom:
          "2025-09-22",
        classificationSystem: "HSN",
        extractorVersion: "test",
      });

    assert.equal(records.length, 2);
    assert.equal(
      records[0]?.sourceDocument
        .sourcePageEnd,
      2,
    );
    assert.equal(
      records[0]?.notification
        .notificationEntryDescription,
      "Birds' eggs, not in shell, and egg yolks",
    );
  },
);
