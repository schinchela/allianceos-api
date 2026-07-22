import {
  StrategyRegistry,
} from "../../shared";

import type {
  IndiaDirectTaxRateStrategy,
} from "../providers/india/data";

import {
  RateEngine,
} from "./rate.engine";

import type {
  RateStrategy,
} from "./rate.strategy";

import {
  AverageRateStrategy,
  CertificateRateStrategy,
  FixedRateStrategy,
  PanDefaultRateStrategy,
  PayerCategoryRateStrategy,
  RecipientCategoryRateStrategy,
  SlabRateStrategy,
  TransactionCategoryRateStrategy,
  TreatyRateStrategy,
} from "./strategies";

const registry =
  new StrategyRegistry<
    IndiaDirectTaxRateStrategy,
    RateStrategy
  >();

registry.register(
  "FIXED",
  new FixedRateStrategy(),
);

registry.register(
  "SLAB",
  new SlabRateStrategy(),
);

registry.register(
  "PAYER_CATEGORY",
  new PayerCategoryRateStrategy(),
);

registry.register(
  "RECIPIENT_CATEGORY",
  new RecipientCategoryRateStrategy(),
);

registry.register(
  "TRANSACTION_CATEGORY",
  new TransactionCategoryRateStrategy(),
);

registry.register(
  "AVERAGE_RATE",
  new AverageRateStrategy(),
);

registry.register(
  "CERTIFICATE",
  new CertificateRateStrategy(),
);

registry.register(
  "TREATY",
  new TreatyRateStrategy(),
);

registry.register(
  "PAN_DEFAULT",
  new PanDefaultRateStrategy(),
);

registry.register(
  "PAYEE_TYPE",
  new RecipientCategoryRateStrategy(),
);

registry.register(
  "PAYER_TYPE",
  new PayerCategoryRateStrategy(),
);

registry.register(
  "RESIDENCY",
  new RecipientCategoryRateStrategy(),
);
export const rateEngine =
  new RateEngine(registry);