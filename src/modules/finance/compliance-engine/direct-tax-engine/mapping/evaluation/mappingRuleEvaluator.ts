/**
 * AllianceOS Finance
 * Direct Tax Mapping Engine
 *
 * File:
 * mappingRuleEvaluator.ts
 *
 * Package:
 * DTX-045H
 */

import type {
  DirectTaxMapping,
  DirectTaxMappingContext,
} from "../entities";

import type {
  DirectTaxMappingStrategy,
} from "../strategies";

import {
  getMappingBaseScore,
} from "./mappingBaseScore";

import {
  getMappingConfidenceBonus,
} from "./mappingConfidence";

import type {
  MappingRuleEvaluation,
  MappingScoreBreakdown,
} from "./mappingEvaluation.types";

import {
  getMappingPriorityBonus,
} from "./mappingPriority";

import {
  getMappingSpecificityBonus,
} from "./mappingSpecificity";

function buildBreakdown(
  mapping: DirectTaxMapping,
): MappingScoreBreakdown {
  const baseScore =
    getMappingBaseScore(mapping);

  const priorityBonus =
    getMappingPriorityBonus(mapping);

  const specificityBonus =
    getMappingSpecificityBonus(mapping);

  const confidenceBonus =
    getMappingConfidenceBonus(mapping);

  return {
    baseScore,
    priorityBonus,
    specificityBonus,
    confidenceBonus,
    finalScore:
      Number(
        (
          baseScore +
          priorityBonus +
          specificityBonus +
          confidenceBonus
        ).toFixed(2),
      ),
  };
}

export class MappingRuleEvaluator {
  constructor(
    private readonly strategies:
      DirectTaxMappingStrategy[],
  ) {}

  evaluateRule(
    context: DirectTaxMappingContext,
    mapping: DirectTaxMapping,
  ): MappingRuleEvaluation {
    if (!mapping.enabled) {
      return {
        mapping,
        strategyName: "DISABLED",
        matched: false,
        strategyEvaluation: {
          matched: false,
          reason: "Mapping rule is disabled.",
        },
        reasons: [
          "Mapping rule is disabled.",
        ],
      };
    }

    const strategy =
      this.strategies.find((item) =>
        item.supports(mapping),
      );

    if (!strategy) {
      return {
        mapping,
        strategyName: "UNSUPPORTED",
        matched: false,
        strategyEvaluation: {
          matched: false,
          reason:
            "No strategy supports this mapping type.",
        },
        reasons: [
          "No strategy supports this mapping type.",
        ],
      };
    }

    const strategyEvaluation =
      strategy.evaluate(
        context,
        mapping,
      );

    if (!strategyEvaluation.matched) {
      return {
        mapping,
        strategyName: strategy.name,
        matched: false,
        strategyEvaluation,
        reasons: [
          strategyEvaluation.reason,
        ],
      };
    }

    const breakdown =
      buildBreakdown(mapping);

    return {
      mapping,
      strategyName: strategy.name,
      matched: true,
      strategyEvaluation,
      breakdown,
      reasons: [
        strategyEvaluation.reason,
        `Base score: ${breakdown.baseScore}`,
        `Priority bonus: ${breakdown.priorityBonus}`,
        `Specificity bonus: ${breakdown.specificityBonus}`,
        `Confidence bonus: ${breakdown.confidenceBonus}`,
        `Final score: ${breakdown.finalScore}`,
      ],
    };
  }

  evaluate(
    context: DirectTaxMappingContext,
    mappings: DirectTaxMapping[],
  ): MappingRuleEvaluation[] {
    return mappings.map((mapping) =>
      this.evaluateRule(
        context,
        mapping,
      ),
    );
  }
}