/**
 * AllianceOS Finance
 * Direct Tax Mapping Engine
 *
 * File:
 * mappingBaseScore.ts
 *
 * Package:
 * DTX-045H
 */

import type {
  DirectTaxMapping,
} from "../entities";

export function getMappingBaseScore(
  mapping: DirectTaxMapping,
): number {
  switch (mapping.mappingType) {
    case "VENDOR":
      return 100;

    case "LEDGER":
      return 95;

    case "LEDGER_GROUP":
      return 90;

    case "EXPENSE_HEAD":
      return 85;

    case "INVENTORY_GROUP":
      return 80;

    case "GST":
      return 75;

    case "PAN":
      return 70;

    case "NARRATION":
      return 60;

    case "CUSTOMER":
      return 55;

    case "VOUCHER_TYPE":
      return 50;

    case "TRANSACTION_TYPE":
      return 45;

    case "DEFAULT":
      return 1;

    default:
      return 0;
  }
}