/**
 * AllianceOS Finance
 * Direct Tax Mapping Engine
 *
 * File:
 * mappingPriority.ts
 *
 * Package:
 * DTX-045H
 */

import type {
  DirectTaxMapping,
} from "../entities";

export function getMappingPriorityBonus(
  mapping: DirectTaxMapping,
): number {
  return Number(
    (mapping.priority / 10).toFixed(2),
  );
}