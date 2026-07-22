/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * higherRate.bootstrap.ts
 *
 * Package:
 * DTX-040
 */

import {
  StrategyRegistry,
} from "../../shared";

import {
  HigherRateEngine,
} from "./higherRate.engine";

import type {
  HigherRateStrategy,
} from "./higherRate.strategy";

import {
  NoHigherRateStrategy,
  PanMissingHigherRateStrategy,
} from "./strategies";

const registry =
  new StrategyRegistry<string, HigherRateStrategy>();

registry.register(
  "PAN_MISSING",
  new PanMissingHigherRateStrategy(),
);

registry.register(
  "NO_HIGHER_RATE",
  new NoHigherRateStrategy(),
);

export const higherRateEngine =
  new HigherRateEngine(registry);