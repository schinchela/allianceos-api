import assert from "node:assert/strict";
import test from "node:test";
import { rankIndiaGstCandidates } from "../business-rules/indiaGstRateDetermination.rules";
import type { IndiaGstRateSearchItem } from "../types/indiaGstRate.types";

function candidate(code: string, description: string, metadata: Record<string, unknown> = {}): IndiaGstRateSearchItem {
  return {
    activationId: "a1", recordSequence: 1, idempotencyKey: code,
    sourceRecordId: code, classificationSystem: "HSN", classificationCode: code,
    classificationId: null, matchScope: code === "*" ? "ANY_CHAPTER" : "HEADING",
    rateEntryType: "STANDARD", taxability: "TAXABLE", totalGstRate: 5,
    cgstRate: 2.5, sgstRate: 2.5, igstRate: 5, utgstRate: null,
    cessRate: null, cessAmount: null, cessUnitCode: null,
    reverseChargeApplicable: false, reverseChargeCategory: null,
    inputTaxCreditAllowed: null, scheduleCode: "SCHEDULE_I", scheduleName: "Schedule I",
    notificationNumber: "09/2025-Central Tax (Rate)", notificationDate: "2025-09-17",
    notificationSerialNumber: "1", notificationEntryDescription: description,
    effectiveFrom: "2025-09-22", effectiveTo: null, automaticActivationAllowed: true,
    metadata,
  };
}

test("ranks exact HSN above chapter and wildcard", () => {
  const ranked = rankIndiaGstCandidates(
    { classificationSystem: "HSN", classificationCode: "300490", effectiveOn: "2026-07-15", description: "medicament" },
    [candidate("30", "Medicaments"), candidate("300490", "Medicaments"), candidate("*", "All medicines")],
  );
  assert.equal(ranked[0]?.classificationCode, "300490");
});

test("excludes a wildcard candidate when no description evidence is available", () => {
  const ranked = rankIndiaGstCandidates(
    { classificationSystem: "HSN", classificationCode: "440100", effectiveOn: "2026-07-15" },
    [candidate("*", "Biomass briquettes or solid bio fuel pellets")],
  );
  assert.equal(ranked.length, 0);
});

test("retains statutory manual-review reasons", () => {
  const ranked = rankIndiaGstCandidates(
    { classificationSystem: "HSN", classificationCode: "300490", effectiveOn: "2026-07-15", description: "drug medicine" },
    [candidate("300490", "All drugs and medicines", { manualReviewRequired: true, manualReviewReasons: ["Exclusion requires review."] })],
  );
  assert.equal(ranked[0]?.unresolvedConditions, true);
  assert.ok(ranked[0]?.unresolvedConditionReasons.includes("Exclusion requires review."));
});


test(
  "ranks a specific heading above broader chapter rows even when the heading needs legal facts",
  () => {
    const heading =
      candidate(
        "3004",
        "Medicaments for therapeutic or prophylactic uses",
        {
          manualReviewRequired:
            true,
          manualReviewReasons: [
            "Legal conditions require review.",
          ],
        },
      );
    heading.matchScope =
      "HEADING";
    heading.recordSequence = 10;

    const chapter =
      candidate(
        "30",
        "Medicaments and medicines",
      );
    chapter.matchScope =
      "CHAPTER";
    chapter.recordSequence = 1;

    const ranked =
      rankIndiaGstCandidates(
        {
          classificationSystem:
            "HSN",
          classificationCode:
            "300490",
          effectiveOn:
            "2026-07-15",
          description:
            "Medicaments and medicines",
        },
        [chapter, heading],
      );

    assert.equal(
      ranked[0]
        ?.classificationCode,
      "3004",
    );
  },
);

test(
  "filters an irrelevant chapter fallback created by a multi-code statutory expression",
  () => {
    const relevant =
      candidate(
        "3004",
        "Medicaments for therapeutic or prophylactic uses",
      );
    relevant.matchScope =
      "HEADING";

    const irrelevant =
      candidate(
        "30",
        "Menthol crystals and peppermint oil",
      );
    irrelevant.matchScope =
      "CHAPTER";

    const ranked =
      rankIndiaGstCandidates(
        {
          classificationSystem:
            "HSN",
          classificationCode:
            "300490",
          effectiveOn:
            "2026-07-15",
          description:
            "Medicaments and medicines",
        },
        [
          irrelevant,
          relevant,
        ],
      );

    assert.equal(
      ranked.some(
        (item) =>
          item
            .notificationEntryDescription
            ?.includes("Menthol") ===
          true,
      ),
      false,
    );
  },
);


test(
  "provisional rate contract preserves legal non-selection semantics",
  () => {
    const unresolved =
      candidate(
        "3004",
        "Medicaments for therapeutic or prophylactic uses",
        {
          manualReviewRequired:
            true,
          manualReviewReasons: [
            "Legal conditions require review.",
          ],
        },
      );

    const ranked =
      rankIndiaGstCandidates(
        {
          classificationSystem:
            "HSN",
          classificationCode:
            "300490",
          effectiveOn:
            "2026-07-15",
          description:
            "Medicaments and medicines",
        },
        [unresolved],
      );

    assert.equal(
      ranked[0]
        ?.totalGstRate,
      5,
    );
    assert.equal(
      ranked[0]
        ?.unresolvedConditions,
      true,
    );
  },
);
