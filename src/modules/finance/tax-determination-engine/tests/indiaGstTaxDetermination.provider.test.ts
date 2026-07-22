import assert from "node:assert/strict";
import test from "node:test";
import {
  IndiaGstTaxDeterminationProvider,
} from "../providers/indiaGstTaxDetermination.provider";

test(
  "maps India GST determination into the shared tax contract",
  async () => {
    const provider =
      new IndiaGstTaxDeterminationProvider({
        async determine() {
          return {
            requestId: "REQ-1",
            sourceModule: "SALES",
            sourceDocumentType:
              "SALES_INVOICE",
            sourceDocumentId:
              "SI-1",
            sourceLineId:
              "LINE-1",
            determination: {
              status: "DETERMINED",
              activationId: "A1",
              effectiveOn:
                "2026-07-15",
              classificationSystem:
                "HSN",
              classificationCode:
                "300490",
              description:
                "Medicaments",
              selected: {
                activationId: "A1",
                recordSequence: 1,
                idempotencyKey: "K1",
                sourceRecordId: "SRC1",
                classificationSystem:
                  "HSN",
                classificationCode:
                  "3004",
                classificationId: null,
                matchScope:
                  "HEADING",
                rateEntryType:
                  "STANDARD",
                taxability:
                  "TAXABLE",
                totalGstRate: 5,
                cgstRate: 2.5,
                sgstRate: 2.5,
                igstRate: 5,
                utgstRate: null,
                cessRate: null,
                cessAmount: null,
                cessUnitCode: null,
                reverseChargeApplicable:
                  false,
                reverseChargeCategory:
                  null,
                inputTaxCreditAllowed:
                  null,
                scheduleCode:
                  "SCHEDULE_I",
                scheduleName:
                  "Schedule I",
                notificationNumber:
                  "09/2025-Central Tax (Rate)",
                notificationDate:
                  "2025-09-17",
                notificationSerialNumber:
                  "234",
                notificationEntryDescription:
                  "Medicaments",
                effectiveFrom:
                  "2025-09-22",
                effectiveTo: null,
                automaticActivationAllowed:
                  false,
                metadata: {},
                matchRank: 5000,
                matchReason:
                  "Heading match",
                classificationSpecificity:
                  4,
                descriptionScore: 100,
                unresolvedConditions:
                  false,
                unresolvedConditionReasons:
                  [],
              },
              provisionalRate: null,
              candidates: [],
              taxBreakup: {
                totalGstRate: 5,
                cgstRate: 2.5,
                sgstRate: 2.5,
                igstRate: 5,
                utgstRate: null,
                cessRate: null,
                cessAmount: null,
              },
              warnings: [],
              missingFacts: [],
              explanation:
                "5% GST determined.",
            },
          };
        },
      });

    const result =
      await provider.determine({
        requestId: "REQ-1",
        sourceModule: "SALES",
        sourceDocumentType:
          "SALES_INVOICE",
        sourceDocumentId: "SI-1",
        sourceLineId: "LINE-1",
        jurisdictionCode: "IN",
        taxRegimeCode: "GST",
        classificationSystem:
          "HSN",
        classificationCode:
          "300490",
        effectiveOn:
          "2026-07-15",
      });

    assert.equal(
      result.status,
      "DETERMINED",
    );
    assert.equal(
      result
        .selected
        ?.rateBreakup
        .totalRate,
      5,
    );
    assert.equal(
      result
        .selected
        ?.provenance
        .providerCode,
      "INDIA_GST",
    );
  },
);
