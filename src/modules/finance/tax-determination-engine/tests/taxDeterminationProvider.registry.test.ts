import assert from "node:assert/strict";
import test from "node:test";
import type {
  TaxDeterminationProvider,
} from "../contracts/taxDetermination.provider";
import {
  TaxDeterminationProviderRegistry,
} from "../registry/taxDeterminationProvider.registry";

function provider():
  TaxDeterminationProvider {
  return {
    providerCode: "INDIA_GST",
    jurisdictionCode: "IN",
    taxRegimeCode: "GST",
    supports: () => true,
    determine: async () => {
      throw new Error(
        "Not required by registry test.",
      );
    },
  };
}

test(
  "resolves a provider by jurisdiction and tax regime",
  () => {
    const registry =
      new TaxDeterminationProviderRegistry();
    registry.register(provider());

    const resolved =
      registry.resolve({
        jurisdictionCode: "in",
        taxRegimeCode: "gst",
        classificationSystem: "HSN",
        classificationCode: "300490",
        effectiveOn: "2026-07-15",
      });

    assert.equal(
      resolved.providerCode,
      "INDIA_GST",
    );
  },
);

test(
  "rejects duplicate provider registration",
  () => {
    const registry =
      new TaxDeterminationProviderRegistry();
    registry.register(provider());

    assert.throws(
      () =>
        registry.register(
          provider(),
        ),
      /already registered/u,
    );
  },
);
