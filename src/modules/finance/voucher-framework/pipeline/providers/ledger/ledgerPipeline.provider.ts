import {
  PostingRepository,
} from "../../../../posting-engine/repositories/posting.repository";

import {
  PostingService,
} from "../../../../posting-engine/services/posting.service";

import type {
  FinancePipelineExecutionContext,
  FinancePipelineExecutionResult,
} from "../../entities";

import type {
  FinancePipelineProvider,
} from "../financePipelineProvider.types";

export class LedgerPipelineProvider
  implements FinancePipelineProvider
{
  readonly pipelineName = "ledger" as const;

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
          "Ledger pipeline skipped because database context is missing.",
      };
    }

    const postingRequestId =
      context.pipelineResults?.posting?.output
        ?.postingRequestId as string | undefined;

    if (!postingRequestId) {
      return {
        pipelineName: this.pipelineName,
        executed: false,
        success: false,
        message:
          "Ledger pipeline skipped because posting request id is missing.",
      };
    }

    const service =
      new PostingService(
        new PostingRepository(db),
      );

    const postingRequest =
      await service.postRequest(
        context.tenantId,
        context.financeTenantId,
        context.organizationId,
        postingRequestId,
        context.metadata?.userId as string | null ?? null,
      );

    return {
      pipelineName: this.pipelineName,
      executed: true,
      success: true,
      message:
        "Ledger pipeline executed through Posting Engine.",
      output: {
        postingRequest,
        postingRequestId,
      },
    };
  }
}