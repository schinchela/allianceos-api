import test from "node:test";
import assert from "node:assert/strict";
import { SalesInvoiceRules } from "./salesInvoice.rules";

test("posted invoice may reverse but may not cancel", () => {
  assert.equal(SalesInvoiceRules.validateTransition("POSTED", "REVERSE"), null);
  assert.match(SalesInvoiceRules.validateTransition("POSTED", "CANCEL") ?? "", /Cannot CANCEL/);
});

test("draft invoice may post or cancel", () => {
  assert.equal(SalesInvoiceRules.validateTransition("DRAFT", "POST"), null);
  assert.equal(SalesInvoiceRules.validateTransition("DRAFT", "CANCEL"), null);
});
