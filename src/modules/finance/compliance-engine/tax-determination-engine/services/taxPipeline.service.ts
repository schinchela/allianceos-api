import type {
  TaxDeterminationContext,
} from "../entities";

import {
  taxPipelineRegistry,
} from "../registry";

export class TaxPipelineService {
  async execute(
    context: TaxDeterminationContext,
  ): Promise<TaxDeterminationContext> {

    let current = context;

    for (const provider of taxPipelineRegistry.ordered()) {
      current = await provider.execute(current);
    }

    return current;
  }

  listStages() {
    return taxPipelineRegistry.ordered().map((provider) => ({
      providerCode: provider.providerCode,
      stageCode: provider.stageCode,
    }));
  }
}