import type {
  DirectTaxMapping,
  DirectTaxMappingContext,
} from "../entities";

import type {
  DirectTaxMappingStrategy,
  DirectTaxStrategyEvaluation,
} from "./mapping.strategy";

export class VendorStrategy
  implements DirectTaxMappingStrategy
{
  readonly name = "Vendor";

  supports(mapping: DirectTaxMapping): boolean {
    return mapping.mappingType === "VENDOR";
  }

  evaluate(
    context: DirectTaxMappingContext,
    mapping: DirectTaxMapping,
  ): DirectTaxStrategyEvaluation {
    if (!mapping.vendorId) {
      return {
        matched: false,
        reason: "Mapping does not define a vendor.",
      };
    }

    if (!context.vendorId) {
      return {
        matched: false,
        reason: "Transaction does not include a vendor.",
      };
    }

    return {
      matched: mapping.vendorId === context.vendorId,
      reason:
        mapping.vendorId === context.vendorId
          ? "Vendor matched."
          : "Vendor did not match.",
    };
  }
}