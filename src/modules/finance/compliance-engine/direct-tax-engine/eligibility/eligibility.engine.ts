/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * eligibility.engine.ts
 *
 * Package:
 * DTX-037
 */

import {
  StrategyRegistry,
} from "../../shared";

import type {
  IndiaDirectTaxWithholdingCode,
} from "../providers/india/data";

import type {
  EligibilityResult,
} from "./eligibility.result";

import type {
  EligibilityStrategy,
} from "./eligibility.strategy";

import type {
  EligibilityContext,
} from "./eligibility.types";

export class EligibilityEngine {
  constructor(
    private readonly registry: StrategyRegistry<
      string,
      EligibilityStrategy
    >,
  ) {}

  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    context: EligibilityContext,
  ): EligibilityResult {
    const results =
      this.registry
        .values()
        .map((strategy) =>
          strategy.evaluate(
            legislation,
            context,
          ),
        );

    const failed =
      results.find(
        (result) => !result.eligible,
      );

    if (failed) {
      return {
        ...failed,
        metadata: {
          ...(failed.metadata ?? {}),
          strategyResults: results,
        },
      };
    }

    return {
      status: "ELIGIBLE",
      eligible: true,
      reason:
        "All eligibility strategies passed.",
      metadata: {
        packageCode: "DTX-037",
        strategyResults: results,
      },
    };
  }
}