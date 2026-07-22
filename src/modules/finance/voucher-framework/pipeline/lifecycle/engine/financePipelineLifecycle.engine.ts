import type {
  FinancePipelineExecution,
} from "../../../entities";

import type {
  FinancePipelineExecutionContext,
} from "../../entities";

import type {
  FinancePipelineExecutionStage,
  FinancePipelineLifecyclePhase,
} from "../entities";

import {
  bootstrapFinancePipelineLifecycleRegistry,
  financePipelineLifecycleRegistry,
} from "../registry";

export class FinancePipelineLifecycleEngine {
  async run(
    params: {
      phase: FinancePipelineLifecyclePhase;
      stage: FinancePipelineExecutionStage;
      context: FinancePipelineExecutionContext;
      execution: FinancePipelineExecution;
      metadata?: Record<string, unknown>;
    },
  ): Promise<void> {
    bootstrapFinancePipelineLifecycleRegistry();

    const lifecycleContext = {
      phase: params.phase,
      stage: params.stage,
      context: params.context,
      execution: params.execution,
      metadata: params.metadata,
    };

    const handlers =
      financePipelineLifecycleRegistry.resolve(
        lifecycleContext,
      );

    for (const handler of handlers) {
      await handler.handle(lifecycleContext);
    }
  }

  async runSuccess(
    context: FinancePipelineExecutionContext,
    execution: FinancePipelineExecution,
  ): Promise<void> {
    await this.run({
      phase: "AFTER",
      stage: "PIPELINE",
      context,
      execution,
    });
  }

  async runFailure(
    context: FinancePipelineExecutionContext,
    execution: FinancePipelineExecution,
  ): Promise<void> {
    await this.run({
      phase: "FAILURE",
      stage: "PIPELINE",
      context,
      execution,
    });
  }
}

export const financePipelineLifecycleEngine =
  new FinancePipelineLifecycleEngine();