import type {
  BusinessContext,
} from "../../../../../../kernel";

import {
  ObligationExecutor,
} from "../../../../obligation-engine/executors/obligation.executor";

import {
  ObligationRepository,
} from "../../../../obligation-engine/repositories";

import type {
  RaiseObligationInput,
} from "../../../../obligation-engine/entities";

import type {
  FinancePipelineExecutionContext,
  FinancePipelineExecutionResult,
} from "../../entities";

import type {
  FinancePipelineProvider,
} from "../financePipelineProvider.types";

type DecisionOutput = {
  plan?: {
    mandatoryInstructions?: Array<{
      action: string;
      payload: Record<string, unknown>;
    }>;
  };
};

function toRaiseObligationInput(
  payload: Record<string, unknown>,
): RaiseObligationInput {
  return {
    organizationId: String(payload.organizationId),
    financialYearId: String(payload.financialYearId),

    ownerEngine: String(payload.ownerEngine),
    ownerDocumentType: String(payload.ownerDocumentType),
    ownerDocumentId: String(payload.ownerDocumentId),

    sourceEngine: String(payload.sourceEngine),
    sourceDocumentType: String(payload.sourceDocumentType),
    sourceDocumentId: String(payload.sourceDocumentId),

    obligationType: "PAYABLE",

    partyId: payload.partyId ? String(payload.partyId) : undefined,
    accountId: payload.accountId ? String(payload.accountId) : undefined,

    documentDate: String(payload.documentDate),
    dueDate: payload.dueDate ? String(payload.dueDate) : undefined,

    currencyCode: payload.currencyCode ? String(payload.currencyCode) : "INR",
    exchangeRate: payload.exchangeRate ? Number(payload.exchangeRate) : 1,

    originalAmount: Number(payload.originalAmount),

    metadata:
      typeof payload.metadata === "object" && payload.metadata !== null
        ? payload.metadata as Record<string, unknown>
        : undefined,
  };
}

export class ObligationPipelineProvider
  implements FinancePipelineProvider
{
  readonly pipelineName = "obligation" as const;

  supports(): boolean {
    return true;
  }

  async execute(
    context: FinancePipelineExecutionContext,
  ): Promise<FinancePipelineExecutionResult> {
    const db = context.metadata?.db as D1Database | undefined;

    if (!db) {
      return {
        pipelineName: this.pipelineName,
        executed: false,
        success: false,
        message: "Obligation pipeline skipped because database context is missing.",
      };
    }

    const decision =
      context.pipelineResults?.decision?.output?.decision as
        | DecisionOutput
        | undefined;

    const instructions =
      decision?.plan?.mandatoryInstructions ?? [];

    const obligationInstructions =
      instructions.filter(
        (instruction) =>
          instruction.action === "RAISE_OBLIGATION",
      );

    if (obligationInstructions.length === 0) {
      return {
        pipelineName: this.pipelineName,
        executed: true,
        success: true,
        message: "No obligation instructions found.",
        output: {
          obligations: [],
        },
      };
    }

    const businessContext: BusinessContext = {
      tenantId: context.tenantId,
      financeTenantId: context.financeTenantId,
      organizationId: context.organizationId,
      financialYearId: context.financialYearId ?? "",
      userId: context.metadata?.userId as string ?? "system",
      timestamp: new Date().toISOString(),
    };

    const executor =
      new ObligationExecutor(
        new ObligationRepository(db),
      );

    const obligations: unknown[] = [];

    for (const instruction of obligationInstructions) {
      const execution =
        await executor.execute(
          businessContext,
          {
            action: "RAISE",
            input: toRaiseObligationInput(
              instruction.payload,
            ),
          },
        );

      if (!execution.success || !execution.data) {
        return {
          pipelineName: this.pipelineName,
          executed: true,
          success: false,
          message:
            execution.issues
              .map((issue) => `${issue.code}: ${issue.message}`)
              .join(" ") ||
            "Failed to raise obligation.",
          metadata: {
            issues: execution.issues,
          },
        };
      }

      obligations.push(execution.data);
    }

    return {
      pipelineName: this.pipelineName,
      executed: true,
      success: true,
      message: "Obligation pipeline executed.",
      output: {
        obligations,
      },
    };
  }
}