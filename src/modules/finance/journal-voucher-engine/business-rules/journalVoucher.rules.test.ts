import assert from "node:assert/strict";
import test from "node:test";

import {
  JournalVoucherRules,
} from "./journalVoucher.rules";

test("journal voucher cancellation is limited to unposted states", () => {
  assert.doesNotThrow(() =>
    JournalVoucherRules.ensureCancellable("DRAFT"),
  );
  assert.doesNotThrow(() =>
    JournalVoucherRules.ensureCancellable("VALIDATED"),
  );
  assert.throws(() =>
    JournalVoucherRules.ensureCancellable("POSTED"),
  );
});

test("journal voucher reversal requires a posted voucher", () => {
  assert.doesNotThrow(() =>
    JournalVoucherRules.ensureReversible("POSTED"),
  );
  assert.throws(() =>
    JournalVoucherRules.ensureReversible("DRAFT"),
  );
  assert.throws(() =>
    JournalVoucherRules.ensureReversible("REVERSED"),
  );
});
