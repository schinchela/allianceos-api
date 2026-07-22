import type {
  BusinessContext,
} from "../../../../../../kernel";

import {
  ExecutionExecutor,
} from "../../../../execution-engine";

import type {
  ExecuteDecisionPlanInput,
} from "../../../../execution-engine/entities";

import type {
  BusinessDecisionResult,
  DecisionPlan,
} from "../../../../decision-engine/entities";

import type {
  FinancePipelineExecutionContext,
  FinancePipelineExecutionResult,
} from "../../entities";

import type {
  FinancePipelineProvider,
} from "../financePipelineProvider.types";

type ExecutionPipelinePayload = {
  sourceEngine?: string;
  sourceDocumentType?: string;
  sourceDocumentId?: string;
  plan?: DecisionPlan;
};

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function hasExecutableInstructions(
  plan: DecisionPlan,
): boolean {
  return (
    plan.mandatoryInstructions.length > 0 ||
    plan.optionalInstructions.length > 0
  );
}

function resolveDecisionPlan(
  context: FinancePipelineExecutionContext,
): DecisionPlan | null {
  const decision =
    context.pipelineResults?.decision?.output
      ?.decision as BusinessDecisionResult | undefined;

  if (decision?.plan) {
    return decision.plan;
  }

  const executionPayload =
    context.pipelinePayloads?.execution;

  if (!isRecord(executionPayload)) {
    return null;
  }

  const plan =
    (executionPayload as ExecutionPipelinePayload).plan;

  return plan ?? null;
}

function buildExecutionInput(
  context: FinancePipelineExecutionContext,
  plan: DecisionPlan,
): ExecuteDecisionPlanInput {
  const executionPayload =
    isRecord(context.pipelinePayloads?.execution)
      ? context.pipelinePayloads
          ?.execution as ExecutionPipelinePayload
      : null;

  return {
    organizationId:
      context.organizationId,

    financialYearId:
      context.financialYearId ?? "",

    sourceEngine:
      executionPayload?.sourceEngine ??
      context.sourceModule ??
      "voucher-framework",

    sourceDocumentType:
      executionPayload?.sourceDocumentType ??
      context.voucherCode ??
      context.eventCode,

    sourceDocumentId:
      executionPayload?.sourceDocumentId ??
      context.sourceDocumentId ??
      "",

    plan,
  };
}

export class ExecutionPipelineProvider
  implements FinancePipelineProvider
{
  readonly pipelineName = "execution" as const;

  supports(): boolean {
    return true;
  }

  async execute(
    context: FinancePipelineExecutionContext,
  ): Promise<FinancePipelineExecutionResult> {
    const db =
      context.metadata?.db as D1Database | undefined;

    if (!db) {
      return {
        pipelineName: this.pipelineName,
        executed: false,
        success: false,
        message:
          "Execution pipeline skipped because database context is missing.",
      };
    }

    const plan =
      resolveDecisionPlan(context);

    if (!plan) {
      return {
        pipelineName: this.pipelineName,
        executed: true,
        success: true,
        message:
          "Execution pipeline skipped because no decision plan was available.",
        output: {
          skipped: true,
          reason: "NO_DECISION_PLAN",
        },
      };
    }

    if (!hasExecutableInstructions(plan)) {
      return {
        pipelineName: this.pipelineName,
        executed: true,
        success: true,
        message:
          "Execution pipeline skipped because the decision plan has no executable instructions.",
        output: {
          skipped: true,
          reason: "EMPTY_DECISION_PLAN",
        },
      };
    }

    const executionInput =
      buildExecutionInput(
        context,
        plan,
      );

    if (!executionInput.sourceDocumentId) {
      return {
        pipelineName: this.pipelineName,
        executed: false,
        success: false,
        message:
          "Execution pipeline failed because source document id is missing.",
      };
    }

        return {
      pipelineName: this.pipelineName,
      executed: true,
      success: true,
      message:
        "Execution pipeline acknowledged for Finance v1. Execution instructions are reserved for future workflow automation.",
      output: {
        skipped: true,
        reason: "FINANCE_V1_EXECUTION_ACKNOWLEDGED",
        sourceDocumentId:
          executionInput.sourceDocumentId,
        instructionCount:
          plan.mandatoryInstructions.length +
          plan.optionalInstructions.length,
      },
    };
  }
}
