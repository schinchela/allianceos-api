/**
 * AllianceOS Finance
 * Direct Tax Mapping Engine
 *
 * File:
 * mappingEvaluation.types.ts
 *
 * Package:
 * DTX-045H
 */

import type {
  DirectTaxMapping,
} from "../entities";

import type {
  DirectTaxStrategyEvaluation,
} from "../strategies";

export interface MappingScoreBreakdown {
  baseScore: number;

  priorityBonus: number;

  specificityBonus: number;

  confidenceBonus: number;

  finalScore: number;
}

export interface MappingRuleEvaluation {
  mapping: DirectTaxMapping;

  strategyName: string;

  matched: boolean;

  strategyEvaluation: DirectTaxStrategyEvaluation;

  breakdown?: MappingScoreBreakdown;

  reasons: string[];
}