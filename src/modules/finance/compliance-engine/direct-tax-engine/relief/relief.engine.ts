import {
  StrategyRegistry,
} from "../../shared";

import type {
  IndiaDirectTaxWithholdingCode,
} from "../providers/india/data";

import type {
  ReliefResult,
} from "./relief.result";

import type {
  ReliefStrategy,
} from "./relief.strategy";

import type {
  ReliefContext,
} from "./relief.types";

export class ReliefEngine {
  constructor(
    private readonly registry: StrategyRegistry<
      string,
      ReliefStrategy
    >,
  ) {}

  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    context: ReliefContext,
  ): ReliefResult {
    const results =
      this.registry
        .values()
        .map((strategy) =>
          strategy.evaluate(
            legislation,
            context,
          ),
        );

    const applicable =
      results.find(
        (result) => result.reliefApplicable,
      );

    if (applicable) {
      return {
        ...applicable,
        metadata: {
          ...(applicable.metadata ?? {}),
          strategyResults: results,
        },
      };
    }

    return {
      status: "NO_RELIEF",
      reliefApplicable: false,
      adjustedRatePercent: null,
      reason: "No relief strategy applied.",
      metadata: {
        packageCode: "DTX-039",
        strategyResults: results,
      },
    };
  }
}