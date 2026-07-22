import assert from "node:assert/strict";
import test from "node:test";
import {
  resolveIndiaGstCandidateFacts,
} from "../business-rules/indiaGstRateFactResolution.rules";
import type {
  IndiaGstRateCandidate,
  IndiaGstRateDeterminationInput,
} from "../types/indiaGstRate.types";

function candidate(
  serial: string,
  code = "3004",
): IndiaGstRateCandidate {
  return {
    activationId: "a1",
    recordSequence: 1,
    idempotencyKey: "k1",
    sourceRecordId: `source-${serial}`,
    classificationSystem: "HSN",
    classificationCode: code,
    classificationId: null,
    matchScope: code === "*" ? "ANY_CHAPTER" : "HEADING",
    rateEntryType: "STANDARD",
    taxability: "TAXABLE",
    totalGstRate: 5,
    cgstRate: 2.5,
    sgstRate: 2.5,
    igstRate: 5,
    utgstRate: null,
    cessRate: null,
    cessAmount: null,
    cessUnitCode: null,
    reverseChargeApplicable: false,
    reverseChargeCategory: null,
    inputTaxCreditAllowed: null,
    scheduleCode: "SCHEDULE_I",
    scheduleName: "Schedule I",
    notificationNumber: "09/2025-Central Tax (Rate)",
    notificationDate: "2025-09-17",
    notificationSerialNumber: serial,
    notificationEntryDescription: "Medicaments",
    effectiveFrom: "2025-09-22",
    effectiveTo: null,
    automaticActivationAllowed: false,
    metadata: {},
    matchRank: 5000,
    matchReason: "Heading match",
    classificationSpecificity: 4,
    descriptionScore: 100,
    unresolvedConditions: true,
    unresolvedConditionReasons: ["Legal conditions require review."],
  };
}

const baseInput: IndiaGstRateDeterminationInput = {
  classificationSystem: "HSN",
  classificationCode: "300490",
  description: "Medicaments and medicines",
  effectiveOn: "2026-07-15",
};

test("resolves heading 3004 when all structured facts satisfy the entry", () => {
  const resolved = resolveIndiaGstCandidateFacts(
    {
      ...baseInput,
      facts: {
        medicine: {
          therapeuticOrProphylacticUse: true,
          putUpInMeasuredDoses: true,
          putUpForRetailSale: true,
          heading3002: false,
          heading3005: false,
          heading3006: false,
        },
      },
    },
    candidate("234"),
  );

  assert.equal(resolved.factResolution.applicability, "APPLIES");
  assert.equal(resolved.unresolvedConditions, false);
});

test("returns exact missing facts for incomplete heading 3004 evidence", () => {
  const resolved = resolveIndiaGstCandidateFacts(
    baseInput,
    candidate("234"),
  );

  assert.equal(resolved.factResolution.applicability, "UNRESOLVED");
  assert.ok(
    resolved.factResolution.missingFacts.includes(
      "facts.medicine.therapeuticOrProphylacticUse",
    ),
  );
});

test("excludes heading 3004 when goods fall under heading 3005", () => {
  const resolved = resolveIndiaGstCandidateFacts(
    {
      ...baseInput,
      facts: {
        medicine: {
          therapeuticOrProphylacticUse: true,
          putUpForRetailSale: true,
          heading3002: false,
          heading3005: true,
          heading3006: false,
        },
      },
    },
    candidate("234"),
  );

  assert.equal(resolved.factResolution.applicability, "DOES_NOT_APPLY");
});

test("allows explicit reviewed candidate resolution with an audit reason", () => {
  const item = candidate("999");
  const resolved = resolveIndiaGstCandidateFacts(
    {
      ...baseInput,
      facts: {
        candidateResolutions: [
          {
            sourceRecordId: item.sourceRecordId,
            applicability: "APPLIES",
            reason: "Reviewed against product specification.",
            resolvedBy: "USER_1",
          },
        ],
      },
    },
    item,
  );

  assert.equal(resolved.factResolution.applicability, "APPLIES");
  assert.equal(
    resolved.factResolution.source,
    "EXPLICIT_CANDIDATE_RESOLUTION",
  );
});
