import type {
  FinancePipelineExecutionContext,
  FinancePipelineExecutionResult,
  FinancePipelineName,
} from "../../entities";

import type {
  FinancePipelineProvider,
} from "../financePipelineProvider.types";

export class NoopFinancePipelineProvider
  implements FinancePipelineProvider
{
  constructor(
    readonly pipelineName: FinancePipelineName,
  ) {}

  supports(
    _context: FinancePipelineExecutionContext,
  ): boolean {
    return true;
  }

  async execute(
    _context: FinancePipelineExecutionContext,
  ): Promise<FinancePipelineExecutionResult> {
    return {
      pipelineName: this.pipelineName,
      executed: true,
      success: true,
      message:
        `Pipeline '${this.pipelineName}' executed as no-op provider.`,
    };
  }
}