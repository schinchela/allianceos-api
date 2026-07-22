import type {
  TaxDeterminationContext,
  TaxSupplyNature,
} from "../entities";
import type { TaxPipelineProvider } from "./taxPipeline.provider";

function determineNature(
  context: TaxDeterminationContext,
): TaxSupplyNature {
  const pos = context.stages.placeOfSupply;

  if (!pos) return "UNKNOWN";
  if (pos.importSupply) return "IMPORT";
  if (pos.exportSupply) return "EXPORT";
  if (pos.zeroRated) return "ZERO_RATED";
  if (pos.sezSupply) return "SEZ";
  if (pos.intraState) return "INTRA_STATE";
  if (pos.interState) return "INTER_STATE";

  return "UNKNOWN";
}

export class NatureOfSupplyPipelineProvider
  implements TaxPipelineProvider
{
  readonly providerCode = "NATURE_OF_SUPPLY_PIPELINE_PROVIDER";
  readonly stageCode = "030_NATURE_OF_SUPPLY";

  async execute(
    context: TaxDeterminationContext,
  ): Promise<TaxDeterminationContext> {
    const natureOfSupply = determineNature(context);

    return {
      ...context,
      stages: {
        ...context.stages,
        natureOfSupply,
      },
      metadata: {
        ...context.metadata,
        natureOfSupply,
      },
    };
  }
}