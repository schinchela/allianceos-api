import { ValuationService } from "../../valuation-engine";

import type {
  TaxDeterminationContext,
} from "../entities";

import type {
  TaxPipelineProvider,
} from "./taxPipeline.provider";

export class ValuationPipelineProvider
  implements TaxPipelineProvider
{
  readonly providerCode = "VALUATION_PIPELINE_PROVIDER";

  readonly stageCode = "050_VALUATION";

  async execute(
    context: TaxDeterminationContext,
  ): Promise<TaxDeterminationContext> {
    const input = context.input;

    const service = new ValuationService();

    const baseAmount =
      input.lines.reduce(
        (sum, line) => sum + line.taxableAmount,
        0,
      );

    const valuation = await service.determine({
      countryCode: input.context.countryCode,
      lawCode: input.context.lawCode,
      lawVersion: input.context.lawVersion,
      transactionDate: input.context.transactionDate,
      baseAmount,
      adjustments: [],
    });

    return {
      ...context,
      stages: {
        ...context.stages,
        valuation,
      },
      metadata: {
        ...context.metadata,
        valuationBaseAmount: baseAmount,
      },
    };
  }
}