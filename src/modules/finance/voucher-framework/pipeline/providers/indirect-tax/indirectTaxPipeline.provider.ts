import {
  TaxDeterminationService,
} from "../../../../compliance-engine/tax-determination-engine";

import type {
  ComplianceCalculationInput,
} from "../../../../compliance-engine/entities";

import type {
  FinancePipelineExecutionContext,
  FinancePipelineExecutionResult,
} from "../../entities";

import type {
  FinancePipelineProvider,
} from "../financePipelineProvider.types";

export class IndirectTaxPipelineProvider
  implements FinancePipelineProvider
{
  readonly pipelineName = "indirectTax" as const;

  supports(): boolean {
    return true;
  }

  async execute(
    context: FinancePipelineExecutionContext,
  ): Promise<FinancePipelineExecutionResult> {

    const payload =
      context.pipelinePayloads?.indirectTax as
        | ComplianceCalculationInput
        | undefined;

    if (!payload) {
      return {
        pipelineName: this.pipelineName,
        executed: false,
        success: false,
        message: "Indirect tax payload missing.",
      };
    }

    const service =
      new TaxDeterminationService();

    const determination =
      await service.determine(payload);

    return {
      pipelineName: this.pipelineName,
      executed: true,
      success: true,
      message:
        "Indirect tax calculated.",
      output: {
        determination,
      },
    };
  }
}