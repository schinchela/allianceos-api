import assert from "node:assert/strict";
import test from "node:test";
import { SalesInvoicePipelineBuilder } from "./salesInvoice.pipelineBuilder";

test("component allocation reconciles to the aggregate line tax", () => {
  const builder = Object.create(SalesInvoicePipelineBuilder.prototype) as any;
  const result = builder.allocateComponentAmounts(100.01, 5, [
    { componentCode: "CGST", rate: 2.5 },
    { componentCode: "SGST", rate: 2.5 },
  ]);
  assert.equal(result.reduce((sum: number, item: { amount: number }) => sum + item.amount, 0), 5);
});

test("intra-state supply excludes IGST", () => {
  const builder = Object.create(SalesInvoicePipelineBuilder.prototype) as any;
  const result = builder.componentRatesForSupply("INTRA_STATE", [
    { componentCode: "CGST", rate: 2.5 },
    { componentCode: "SGST", rate: 2.5 },
    { componentCode: "IGST", rate: 5 },
  ]);
  assert.deepEqual(result.map((item: { componentCode: string }) => item.componentCode), ["CGST", "SGST"]);
});
