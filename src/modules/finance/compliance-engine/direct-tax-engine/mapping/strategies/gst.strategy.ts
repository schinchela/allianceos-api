import type {
  DirectTaxMapping,
  DirectTaxMappingContext,
} from "../entities";

import type {
  DirectTaxMappingStrategy,
  DirectTaxStrategyEvaluation,
} from "./mapping.strategy";

function matchesOptional(
  mappingValue: string | undefined,
  contextValue: string | undefined,
): boolean {
  if (!mappingValue) {
    return true;
  }

  return mappingValue === contextValue;
}

export class GSTStrategy
  implements DirectTaxMappingStrategy
{
  readonly name = "GST";

  supports(mapping: DirectTaxMapping): boolean {
    return mapping.mappingType === "GST";
  }

  evaluate(
    context: DirectTaxMappingContext,
    mapping: DirectTaxMapping,
  ): DirectTaxStrategyEvaluation {
    const matched =
      matchesOptional(
        mapping.gstTaxability,
        context.gstTaxability,
      ) &&
      matchesOptional(
        mapping.gstHsn,
        context.gstHsn,
      ) &&
      matchesOptional(
        mapping.gstSac,
        context.gstSac,
      );

    return {
      matched,
      reason: matched
        ? "GST attributes matched."
        : "GST attributes did not match.",
    };
  }
}