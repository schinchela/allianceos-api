import assert from "node:assert/strict";
import test from "node:test";
import {
  DefaultIndiaGstRateDeterminationAdapter,
} from "../adapters/defaultIndiaGstRateDetermination.adapter";
import type {
  IndiaGstRateDeterminationResult,
} from "../types/indiaGstRate.types";

function determinedResult():
  IndiaGstRateDeterminationResult {
  return {
    status: "DETERMINED",
    activationId: "a1",
    effectiveOn: "2026-07-15",
    classificationSystem: "HSN",
    classificationCode: "300490",
    description:
      "Medicaments and medicines",
    selected: null,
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
  };
}

test(
  "preserves source-document context while delegating statutory determination",
  async () => {
    const calls: unknown[] = [];
    const service = {
      async determineRate(
        input: unknown,
      ) {
        calls.push(input);
        return determinedResult();
      },
    };

    const adapter =
      new DefaultIndiaGstRateDeterminationAdapter(
        service as never,
      );

    const response =
      await adapter.determine({
        requestId: "REQ-1",
        sourceModule: "SALES",
        sourceDocumentType:
          "SALES_INVOICE",
        sourceDocumentId: "SI-1",
        sourceLineId: "LINE-1",
        classificationSystem:
          "HSN",
        classificationCode:
          "300490",
        description:
          "Medicaments and medicines",
        effectiveOn:
          "2026-07-15",
      });

    assert.equal(
      calls.length,
      1,
    );
    assert.equal(
      response.requestId,
      "REQ-1",
    );
    assert.equal(
      response.sourceModule,
      "SALES",
    );
    assert.equal(
      response.sourceDocumentId,
      "SI-1",
    );
    assert.equal(
      response
        .determination
        .taxBreakup
        .totalGstRate,
      5,
    );
  },
);

test(
  "passes structured facts through without exposing repository concerns",
  async () => {
    let received:
      | Record<string, unknown>
      | undefined;

    const service = {
      async determineRate(
        input:
          Record<string, unknown>,
      ) {
        received = input;
        return determinedResult();
      },
    };

    const adapter =
      new DefaultIndiaGstRateDeterminationAdapter(
        service as never,
      );

    await adapter.determine({
      sourceModule: "PURCHASE",
      classificationSystem:
        "HSN",
      classificationCode:
        "300490",
      effectiveOn:
        "2026-07-15",
      facts: {
        medicine: {
          therapeuticOrProphylacticUse:
            true,
          putUpForRetailSale:
            true,
          heading3002: false,
          heading3005: false,
          heading3006: false,
        },
      },
    });

    assert.deepEqual(
      received?.facts,
      {
        medicine: {
          therapeuticOrProphylacticUse:
            true,
          putUpForRetailSale:
            true,
          heading3002: false,
          heading3005: false,
          heading3006: false,
        },
      },
    );
  },
);
