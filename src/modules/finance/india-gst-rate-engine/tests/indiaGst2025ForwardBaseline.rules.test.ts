import assert from "node:assert/strict";
import test from "node:test";

import {
  resolveIndiaGst2025ForwardMiss,
} from "../business-rules/indiaGst2025ForwardBaseline.rules";

test("pre-baseline dates return historical rate not loaded", () => {
  assert.equal(
    resolveIndiaGst2025ForwardMiss(
      "2025-09-21",
    ).reason,
    "HISTORICAL_RATE_NOT_LOADED",
  );
});

test("post-baseline misses return not configured", () => {
  assert.equal(
    resolveIndiaGst2025ForwardMiss(
      "2025-09-22",
    ).reason,
    "NOT_CONFIGURED",
  );
});
