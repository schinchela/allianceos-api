import {
  StrategyRegistry,
} from "../../shared";

import type {
  IndiaDirectTaxThresholdStrategy,
} from "../providers/india/data";

import {
  ThresholdEngine,
} from "./threshold.engine";

import type {
  ThresholdStrategy,
} from "./threshold.strategy";

import {
  AggregateOrStampDutyThresholdStrategy,
  AggregateThresholdStrategy,
  ExcessOverThresholdStrategy,
  MonthlyThresholdStrategy,
  NoneThresholdStrategy,
  PerTransactionOrAggregateThresholdStrategy,
  PerTransactionThresholdStrategy,
  SlabThresholdStrategy,
} from "./strategies";

const registry =
  new StrategyRegistry<
    IndiaDirectTaxThresholdStrategy,
    ThresholdStrategy
  >();

registry.register(
  "NONE",
  new NoneThresholdStrategy(),
);

registry.register(
  "SLAB",
  new SlabThresholdStrategy(),
);

registry.register(
  "PER_TRANSACTION",
  new PerTransactionThresholdStrategy(),
);

registry.register(
  "AGGREGATE",
  new AggregateThresholdStrategy(),
);

registry.register(
  "PER_TRANSACTION_OR_AGGREGATE",
  new PerTransactionOrAggregateThresholdStrategy(),
);

registry.register(
  "MONTHLY_OR_PART_MONTH",
  new MonthlyThresholdStrategy(),
);

registry.register(
  "AGGREGATE_OR_STAMP_DUTY_VALUE",
  new AggregateOrStampDutyThresholdStrategy(),
);

registry.register(
  "EXCESS_OVER_THRESHOLD",
  new ExcessOverThresholdStrategy(),
);

export const thresholdEngine =
  new ThresholdEngine(registry);