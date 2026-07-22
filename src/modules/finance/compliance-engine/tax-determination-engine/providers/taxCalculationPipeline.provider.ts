import { ComplianceService } from "../../services";

import type {
  TaxDeterminationContext,
} from "../entities";

import type {
  TaxPipelineProvider,
} from "./taxPipeline.provider";

export class TaxCalculationPipelineProvider
  implements TaxPipelineProvider
{
  readonly providerCode = "TAX_CALCULATION_PIPELINE_PROVIDER";

  readonly stageCode = "060_TAX_CALCULATION";

  async execute(
    context: TaxDeterminationContext,
  ): Promise<TaxDeterminationContext> {
    const service = new ComplianceService();

    const calculation = await service.calculate(context.input);

    return {
      ...context,
      stages: {
        ...context.stages,
        calculation,
      },
    };
  }
}