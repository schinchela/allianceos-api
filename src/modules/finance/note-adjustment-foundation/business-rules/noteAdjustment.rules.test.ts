import assert from "node:assert/strict";
import test from "node:test";

import { NoteAdjustmentRules } from "./noteAdjustment.rules";

test("rejects an adjustment above the original document balance", () => {
  const result = NoteAdjustmentRules.validateOriginalDocument({
    noteKind: "CREDIT_NOTE",
    noteAmount: 600,
    originalDocumentAmount: 1000,
    alreadyAdjustedAmount: 500,
    originalDocumentStatus: "POSTED",
    notePartyId: "party-1",
    originalDocumentPartyId: "party-1",
  });

  assert.equal(result.valid, false);
  assert.equal(result.availableAmount, 500);
});

test("accepts a valid partial adjustment", () => {
  const result = NoteAdjustmentRules.validateOriginalDocument({
    noteKind: "DEBIT_NOTE",
    noteAmount: 250,
    originalDocumentAmount: 1000,
    alreadyAdjustedAmount: 200,
    originalDocumentStatus: "POSTED",
  });

  assert.equal(result.valid, true);
  assert.equal(result.availableAmount, 800);
});

test("posted notes must be reversed rather than cancelled", () => {
  assert.throws(() => NoteAdjustmentRules.ensureCancellable("POSTED"));
  assert.doesNotThrow(() => NoteAdjustmentRules.ensureReversible("POSTED"));
});
