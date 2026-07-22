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

export class PANStrategy
  implements DirectTaxMappingStrategy
{
  readonly name = "PAN";

  supports(mapping: DirectTaxMapping): boolean {
    return mapping.mappingType === "PAN";
  }

  evaluate(
    context: DirectTaxMappingContext,
    mapping: DirectTaxMapping,
  ): DirectTaxStrategyEvaluation {
    const matched =
      matchesOptional(
        mapping.panStatus,
        context.panStatus,
      ) &&
      matchesOptional(
        mapping.panCategory,
        context.panCategory,
      );

    return {
      matched,
      reason: matched
        ? "PAN attributes matched."
        : "PAN attributes did not match.",
    };
  }
}