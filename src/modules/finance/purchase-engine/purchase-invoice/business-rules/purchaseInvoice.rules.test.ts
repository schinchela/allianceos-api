import assert from "node:assert/strict";
import test from "node:test";
import { PurchaseInvoiceRules } from "./purchaseInvoice.rules";

test("purchase invoice lifecycle permits draft posting and posted reversal", () => {
  assert.equal(PurchaseInvoiceRules.validateTransition("DRAFT", "POST"), null);
  assert.equal(PurchaseInvoiceRules.validateTransition("POSTED", "REVERSE"), null);
  assert.notEqual(PurchaseInvoiceRules.validateTransition("POSTED", "CANCEL"), null);
});

test("purchase totals include discount before GST", () => {
  assert.deepEqual(
    PurchaseInvoiceRules.calculateTotals([
      { quantity: 2, rate: 100, discount: 20, taxRate: 5 } as never,
    ]),
    { netAmount: 180, totalTaxAmount: 9, totalAmount: 189 },
  );
});
