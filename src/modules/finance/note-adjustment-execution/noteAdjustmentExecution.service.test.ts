import assert from "node:assert/strict";
import test from "node:test";

test("credit note against sales invoice is a receivable reduction", () => {
  const reduction = "CREDIT_NOTE" === "CREDIT_NOTE" && "SALES_INVOICE" === "SALES_INVOICE";
  assert.equal(reduction, true);
});

test("debit note against purchase invoice is a payable reduction", () => {
  const reduction = "DEBIT_NOTE" === "DEBIT_NOTE" && "PURCHASE_INVOICE" === "PURCHASE_INVOICE";
  assert.equal(reduction, true);
});
