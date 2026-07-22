import {
  DecisionExecutor,
} from "../../../../decision-engine";

import type {
  BusinessContext,
} from "../../../../../../kernel";

import type {
  BusinessDecisionInput,
} from "../../../../decision-engine/entities";

import type {
  FinancePipelineExecutionContext,
  FinancePipelineExecutionResult,
} from "../../entities";

import type {
  FinancePipelineProvider,
} from "../financePipelineProvider.types";

export class DecisionPipelineProvider
  implements FinancePipelineProvider
{
  readonly pipelineName = "decision" as const;

  supports(): boolean {
    return true;
  }

  async execute(
    context: FinancePipelineExecutionContext,
  ): Promise<FinancePipelineExecutionResult> {

    const decisionInput =
      context.pipelinePayloads?.decision as
        | BusinessDecisionInput
        | undefined;

    if (!decisionInput) {
      return {
        pipelineName: this.pipelineName,
        executed: false,
        success: false,
        message:
          "Decision payload missing.",
      };
    }

    const executor =
      new DecisionExecutor();

    const businessContext: BusinessContext = {
      tenantId:
        context.tenantId,
      financeTenantId:
        context.financeTenantId,
      organizationId:
        context.organizationId,
      financialYearId:
        context.financialYearId ?? "",
      userId:
        context.metadata?.userId as string ??
        "system",
      timestamp:
        new Date().toISOString(),
    };

    const result =
      await executor.execute(
        businessContext,
        decisionInput,
      );

    return {
      pipelineName:
        this.pipelineName,

      executed: true,

      success:
        result.success,

      message:
        result.success
          ? "Decision pipeline executed."
          : "Decision pipeline failed.",

      output: result.data
        ? {
            decision:
              result.data,
          }
        : undefined,

      metadata: {
        issues:
          result.issues,
      },
    };
  }
}