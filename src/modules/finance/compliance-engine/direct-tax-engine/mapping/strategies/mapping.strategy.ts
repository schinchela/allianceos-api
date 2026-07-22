/**
 * AllianceOS Finance
 * Direct Tax Mapping Engine
 *
 * File:
 * mapping.strategy.ts
 *
 * Package:
 * DTX-045H
 */

import type {
  DirectTaxMapping,
  DirectTaxMappingContext,
} from "../entities";

export interface DirectTaxStrategyEvaluation {
  matched: boolean;

  reason: string;
}

export interface DirectTaxMappingStrategy {
  readonly name: string;

  supports(
    mapping: DirectTaxMapping,
  ): boolean;

  evaluate(
    context: DirectTaxMappingContext,
    mapping: DirectTaxMapping,
  ): DirectTaxStrategyEvaluation;
}