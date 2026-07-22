import assert from "node:assert/strict";
import test from "node:test";
import {
  TransactionStatutoryPreviewService,
} from "./transactionStatutoryPreview.service";

test(
  "builds a postable compatibility preview from a trusted GST snapshot",
  () => {
    const service =
      Object.create(
        TransactionStatutoryPreviewService
          .prototype,
      ) as TransactionStatutoryPreviewService;

    const preview =
      service.previewFromTrustedSnapshot(
        {
          documentType:
            "SALES_INVOICE",
          documentId: "SI-1",
          transactionDate:
            "2026-07-15",
          lawVersion: "2017",
          lines: [
            {
              lineId: "L1",
              lineNumber: 1,
              itemType: "GOODS",
              description:
                "Medicaments",
              classificationCode:
                "300490",
            },
          ],
        },
        {
          schemaVersion: "1.0",
          jurisdictionCode: "IN",
          taxRegimeCode: "GST",
          determinedAt:
            "2026-07-15T00:00:00.000Z",
          invoiceDate:
            "2026-07-15",
          supplyType:
            "INTRA_STATE",
          status:
            "DETERMINED",
          lines: [
            {
              lineNumber: 1,
              classificationSystem:
                "HSN",
              requestedClassificationCode:
                "300490",
              description:
                "Medicaments",
              status:
                "DETERMINED",
              totalRate: 5,
              components: [
                {
                  componentCode:
                    "CGST",
                  rate: 2.5,
                },
                {
                  componentCode:
                    "SGST",
                  rate: 2.5,
                },
                {
                  componentCode:
                    "IGST",
                  rate: 5,
                },
                {
                  componentCode:
                    "UTGST",
                  rate: null,
                },
              ],
              providerCode:
                "INDIA_GST",
              activationId: "A1",
              sourceRecordId:
                "SRC1",
              notificationNumber:
                "09/2025-Central Tax (Rate)",
              notificationDate:
                "2025-09-17",
              notificationSerialNumber:
                "234",
              scheduleCode:
                "SCHEDULE_I",
              effectiveFrom:
                "2025-09-22",
              effectiveTo: null,
              warnings: [],
              missingFacts: [],
              explanation:
                "5% GST determined.",
            },
          ],
        },
      );

    assert.equal(
      preview.blocking,
      false,
    );
    assert.equal(
      preview
        .determinedLineCount,
      1,
    );
    assert.equal(
      preview.lines[0]
        ?.determination
        ?.snapshot
        ?.totalGstRate,
      5,
    );
    assert.equal(
      preview.lines[0]
        ?.determination
        ?.snapshot
        ?.notificationSerialNumber,
      "234",
    );
  },
);

test(
  "blocks when the trusted classification differs from the invoice line",
  () => {
    const service =
      Object.create(
        TransactionStatutoryPreviewService
          .prototype,
      ) as TransactionStatutoryPreviewService;

    const preview =
      service.previewFromTrustedSnapshot(
        {
          documentType:
            "SALES_INVOICE",
          documentId: "SI-1",
          transactionDate:
            "2026-07-15",
          lines: [
            {
              lineId: "L1",
              lineNumber: 1,
              itemType: "GOODS",
              description:
                "Medicaments",
              classificationCode:
                "300510",
            },
          ],
        },
        {
          schemaVersion: "1.0",
          jurisdictionCode: "IN",
          taxRegimeCode: "GST",
          determinedAt:
            "2026-07-15T00:00:00.000Z",
          invoiceDate:
            "2026-07-15",
          supplyType:
            "INTRA_STATE",
          status:
            "DETERMINED",
          lines: [
            {
              lineNumber: 1,
              classificationSystem:
                "HSN",
              requestedClassificationCode:
                "300490",
              description:
                "Medicaments",
              status:
                "DETERMINED",
              totalRate: 5,
              components: [],
              providerCode:
                "INDIA_GST",
              activationId: "A1",
              sourceRecordId:
                "SRC1",
              notificationNumber:
                "09/2025-Central Tax (Rate)",
              notificationDate:
                "2025-09-17",
              notificationSerialNumber:
                "234",
              scheduleCode:
                "SCHEDULE_I",
              effectiveFrom:
                "2025-09-22",
              effectiveTo: null,
              warnings: [],
              missingFacts: [],
              explanation:
                "5% GST determined.",
            },
          ],
        },
      );

    assert.equal(
      preview.blocking,
      true,
    );
    assert.equal(
      preview.failedLineCount,
      1,
    );
  },
);
