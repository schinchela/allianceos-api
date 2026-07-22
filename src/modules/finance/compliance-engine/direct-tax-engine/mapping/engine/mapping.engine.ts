/**
 * AllianceOS Finance
 * Direct Tax Mapping Engine
 *
 * File:
 * mapping.engine.ts
 *
 * Package:
 * DTX-045H
 */

import type {
  DirectTaxMapping,
  DirectTaxMappingContext,
  DirectTaxMappingResult,
  DirectTaxMappingTraceEntry,
} from "../entities";

import {
  MappingRuleEvaluator,
} from "../evaluation";

import type {
  DirectTaxMappingStrategy,
} from "../strategies";

export class DirectTaxMappingEngine {
  private readonly evaluator: MappingRuleEvaluator;

  constructor(
    strategies: DirectTaxMappingStrategy[],
  ) {
    this.evaluator =
      new MappingRuleEvaluator(strategies);
  }

  evaluate(
    context: DirectTaxMappingContext,
    mappings: DirectTaxMapping[],
  ): DirectTaxMappingResult {
    const evaluations =
      this.evaluator.evaluate(
        context,
        mappings,
      );

    const trace: DirectTaxMappingTraceEntry[] =
      evaluations.map((evaluation) => ({
        mappingId:
          evaluation.mapping.id,
        mappingName:
          evaluation.mapping.mappingName,
        mappingType:
          evaluation.mapping.mappingType,
        matched:
          evaluation.matched,
        score:
          evaluation.breakdown?.finalScore ?? 0,
        reason:
          evaluation.reasons.join(" | "),
      }));

    const winner =
      evaluations
        .filter((evaluation) => evaluation.matched)
        .sort(
          (left, right) =>
            (right.breakdown?.finalScore ?? 0) -
            (left.breakdown?.finalScore ?? 0),
        )[0];

    if (!winner) {
      return {
        matched: false,
        confidence: 0,
        reason:
          "No Direct Tax mapping rule matched.",
        trace,
        metadata: {
          evaluations,
        },
      };
    }

    return {
      matched: true,
      paymentNatureCode:
        winner.mapping.paymentNatureCode,
      withholdingCode:
        winner.mapping.withholdingCode,
      category:
        winner.mapping.category,
      taxDirection:
        winner.mapping.taxDirection,
      confidence:
        winner.mapping.confidence,
      matchedMapping:
        winner.mapping,
      reason:
        `Selected mapping '${winner.mapping.mappingName}' with score ${winner.breakdown?.finalScore ?? 0}.`,
      trace,
      metadata: {
        selectedEvaluation:
          winner,
        evaluations,
      },
    };
  }
}