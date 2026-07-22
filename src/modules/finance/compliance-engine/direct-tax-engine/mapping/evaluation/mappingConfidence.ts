/**
 * AllianceOS Finance
 * Direct Tax Mapping Engine
 *
 * File:
 * mappingConfidence.ts
 *
 * Package:
 * DTX-045H
 */

import type {
  DirectTaxMapping,
} from "../entities";

export function getMappingConfidenceBonus(
  mapping: DirectTaxMapping,
): number {
  return Number(
    ((mapping.confidence ?? 0) * 10).toFixed(2),
  );
}