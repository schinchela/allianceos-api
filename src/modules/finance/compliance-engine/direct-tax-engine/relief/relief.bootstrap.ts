import {
  StrategyRegistry,
} from "../../shared";

import {
  ReliefEngine,
} from "./relief.engine";

import type {
  ReliefStrategy,
} from "./relief.strategy";

import {
  ExemptionStrategy,
  LowerCertificateStrategy,
  NilCertificateStrategy,
  TreatyStrategy,
} from "./strategies";

const registry =
  new StrategyRegistry<string, ReliefStrategy>();

registry.register(
  "EXEMPTION",
  new ExemptionStrategy(),
);

registry.register(
  "NIL_CERTIFICATE",
  new NilCertificateStrategy(),
);

registry.register(
  "LOWER_CERTIFICATE",
  new LowerCertificateStrategy(),
);

registry.register(
  "TREATY",
  new TreatyStrategy(),
);

export const reliefEngine =
  new ReliefEngine(registry);