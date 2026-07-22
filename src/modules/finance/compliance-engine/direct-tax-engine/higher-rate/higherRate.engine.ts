/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * higherRate.engine.ts
 *
 * Package:
 * DTX-040
 */

import {
  StrategyRegistry,
} from "../../shared";

import type {
  IndiaDirectTaxWithholdingCode,
} from "../providers/india/data";

import type {
  HigherRateResult,
} from "./higherRate.result";

import type {
  HigherRateStrategy,
} from "./higherRate.strategy";

import type {
  HigherRateContext,
} from "./higherRate.types";

export class HigherRateEngine {
  constructor(
    private readonly registry: StrategyRegistry<
      string,
      HigherRateStrategy
    >,
  ) {}

  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    context: HigherRateContext,
  ): HigherRateResult {
    const results =
      this.registry
        .values()
        .map((strategy) =>
          strategy.evaluate(
            legislation,
            context,
          ),
        );

    const applied =
      results.find(
        (result) =>
          result.higherRateApplicable,
      );

    if (applied) {
      return {
        ...applied,
        metadata: {
          ...(applied.metadata ?? {}),
          strategyResults: results,
        },
      };
    }

    return {
      status: "NO_HIGHER_RATE",
      higherRateApplicable: false,
      effectiveRatePercent:
        context.reliefRatePercent ??
        context.baseRatePercent,
      baseRatePercent:
        context.baseRatePercent,
      reason:
        "No higher-rate strategy applied.",
      metadata: {
        packageCode: "DTX-040",
        strategyResults: results,
      },
    };
  }
}