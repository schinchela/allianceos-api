import type {
  FinancePipelineExecution,
} from "../../../entities";

import type {
  FinancePipelineExecutionContext,
} from "../../entities";

import type {
  FinancePipelineEvent,
} from "../entities";

import {
  bootstrapFinancePipelineEventRegistry,
  financePipelineEventRegistry,
} from "../registry";

function buildEvent(
  context: FinancePipelineExecutionContext,
  execution: FinancePipelineExecution,
): FinancePipelineEvent {
  return {
    eventType: execution.success
      ? "PIPELINE_SUCCEEDED"
      : "PIPELINE_FAILED",
    eventCode: context.eventCode,
    voucherCode: context.voucherCode ?? null,
    sourceModule: context.sourceModule ?? null,
    sourceDocumentId:
      context.sourceDocumentId ?? null,
    sourceDocumentNumber:
      context.sourceDocumentNumber ?? null,
    sourceDocumentDate:
      context.sourceDocumentDate ?? null,
    success: execution.success,
    metadata: {
      pipelineCount: execution.results.length,
      failedPipelines: execution.results
        .filter((result) => !result.success)
        .map((result) => result.pipelineName),
    },
  };
}

export class FinancePipelineEventEngine {
  async publish(
    context: FinancePipelineExecutionContext,
    execution: FinancePipelineExecution,
  ): Promise<void> {
    bootstrapFinancePipelineEventRegistry();

    const event = buildEvent(
      context,
      execution,
    );

    const publishers =
      financePipelineEventRegistry.resolve(context);

    for (const publisher of publishers) {
      await publisher.publish(
        context,
        execution,
        event,
      );
    }
  }
}

export const financePipelineEventEngine =
  new FinancePipelineEventEngine();