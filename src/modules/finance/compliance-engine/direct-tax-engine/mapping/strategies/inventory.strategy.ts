import type {
  DirectTaxMapping,
  DirectTaxMappingContext,
} from "../entities";

import type {
  DirectTaxMappingStrategy,
  DirectTaxStrategyEvaluation,
} from "./mapping.strategy";

export class InventoryStrategy
  implements DirectTaxMappingStrategy
{
  readonly name = "Inventory";

  supports(mapping: DirectTaxMapping): boolean {
    return mapping.mappingType === "INVENTORY_GROUP";
  }

  evaluate(
    context: DirectTaxMappingContext,
    mapping: DirectTaxMapping,
  ): DirectTaxStrategyEvaluation {
    if (!mapping.inventoryGroupId) {
      return {
        matched: false,
        reason: "Mapping does not define an inventory group.",
      };
    }

    if (!context.inventoryGroupId) {
      return {
        matched: false,
        reason: "Transaction does not include an inventory group.",
      };
    }

    return {
      matched:
        mapping.inventoryGroupId === context.inventoryGroupId,
      reason:
        mapping.inventoryGroupId === context.inventoryGroupId
          ? "Inventory group matched."
          : "Inventory group did not match.",
    };
  }
}