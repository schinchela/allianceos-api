import assert from "node:assert/strict";
import test from "node:test";
import {
  SalesInvoiceTaxDeterminationService,
} from "./salesInvoiceTaxDetermination.service";

test(
  "accepts a complete matching determined snapshot",
  () => {
    SalesInvoiceTaxDeterminationService
      .ensurePostableSnapshot({
        invoiceDate:
          "2026-07-15",
        taxProfileSnapshot:
          JSON.stringify({
            schemaVersion: "1.0",
            jurisdictionCode:
              "IN",
            taxRegimeCode:
              "GST",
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
                activationId:
                  "A1",
                sourceRecordId:
                  "S1",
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
                effectiveTo:
                  null,
                warnings: [],
                missingFacts: [],
                explanation:
                  "5% GST determined.",
              },
            ],
          }),
        lines: [
          {
            itemType:
              "GOODS",
            hsnSacCode:
              "300490",
            taxRate: 5,
          },
        ],
      });
  },
);

test(
  "blocks posting when the tax snapshot is absent",
  () => {
    assert.throws(
      () =>
        SalesInvoiceTaxDeterminationService
          .ensurePostableSnapshot({
            invoiceDate:
              "2026-07-15",
            taxProfileSnapshot:
              null,
            lines: [
              {
                itemType:
                  "GOODS",
                hsnSacCode:
                  "300490",
                taxRate: 5,
              },
            ],
          }),
      /tax determination snapshot is required/u,
    );
  },
);

test(
  "blocks posting when classification changed after determination",
  () => {
    assert.throws(
      () =>
        SalesInvoiceTaxDeterminationService
          .ensurePostableSnapshot({
            invoiceDate:
              "2026-07-15",
            taxProfileSnapshot:
              JSON.stringify({
                schemaVersion: "1.0",
                jurisdictionCode: "IN",
                taxRegimeCode: "GST",
                determinedAt: "2026-07-15T00:00:00.000Z",
                invoiceDate: "2026-07-15",
                supplyType: "INTRA_STATE",
                status: "DETERMINED",
                lines: [
                  {
                    lineNumber: 1,
                    classificationSystem: "HSN",
                    requestedClassificationCode: "300490",
                    description: "Medicaments",
                    status: "DETERMINED",
                    totalRate: 5,
                    components: [],
                    providerCode: "INDIA_GST",
                    activationId: "A1",
                    sourceRecordId: "S1",
                    notificationNumber: "09/2025-Central Tax (Rate)",
                    notificationDate: "2025-09-17",
                    notificationSerialNumber: "234",
                    scheduleCode: "SCHEDULE_I",
                    effectiveFrom: "2025-09-22",
                    effectiveTo: null,
                    warnings: [],
                    missingFacts: [],
                    explanation: "5% GST determined.",
                  },
                ],
              }),
            lines: [
              {
                itemType:
                  "GOODS",
                hsnSacCode:
                  "300510",
                taxRate: 5,
              },
            ],
          }),
      /snapshot is stale/u,
    );
  },
);
