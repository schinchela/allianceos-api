/**
 * AllianceOS Finance
 * Direct Tax Mapping Engine
 *
 * File:
 * mappingSpecificity.ts
 *
 * Package:
 * DTX-045H
 */

import type {
  DirectTaxMapping,
} from "../entities";

export function getMappingSpecificityBonus(
  mapping: DirectTaxMapping,
): number {
  const fields = [
    mapping.ledgerId,
    mapping.ledgerGroupId,
    mapping.vendorId,
    mapping.customerId,
    mapping.partyId,
    mapping.expenseHead,
    mapping.inventoryGroupId,
    mapping.gstTaxability,
    mapping.gstHsn,
    mapping.gstSac,
    mapping.panStatus,
    mapping.panCategory,
    mapping.residency,
    mapping.transactionType,
    mapping.voucherType,
    mapping.narrationContains,
    mapping.amountMin,
    mapping.amountMax,
    mapping.taxDirection,
  ];

  return fields.filter(
    (value) =>
      value !== null &&
      value !== undefined &&
      String(value).trim().length > 0,
  ).length;
}