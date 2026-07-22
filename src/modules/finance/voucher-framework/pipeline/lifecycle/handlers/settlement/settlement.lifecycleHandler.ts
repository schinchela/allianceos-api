import {
  SettlementLifecycleRepository,
} from "../../../../../settlement-engine/repositories";

import {
  SettlementLifecycleService,
} from "../../../../../settlement-engine/services";

import type {
  FinancePipelineLifecycleContext,
  FinancePipelineLifecycleHandler,
} from "../../entities";

function settlementIdFromLifecycle(
  lifecycleContext: FinancePipelineLifecycleContext,
): string | null {
  const settlementId =
    lifecycleContext.execution.pipelineResults.settlement
      ?.output?.settlementId;

  return typeof settlementId === "string"
    ? settlementId
    : null;
}

function postingRequestIdFromLifecycle(
  lifecycleContext: FinancePipelineLifecycleContext,
): string | null {
  const postingRequestId =
    lifecycleContext.execution.pipelineResults.posting
      ?.output?.postingRequestId;

  return typeof postingRequestId === "string"
    ? postingRequestId
    : null;
}

function dbFromLifecycle(
  lifecycleContext: FinancePipelineLifecycleContext,
): D1Database | null {
  return (
    lifecycleContext.context.metadata?.db as
      | D1Database
      | undefined
  ) ?? null;
}

function userIdFromLifecycle(
  lifecycleContext: FinancePipelineLifecycleContext,
): string | null {
  return (
    lifecycleContext.context.metadata?.userId as
      | string
      | null
      | undefined
  ) ?? null;
}

export class SettlementLifecycleHandler
  implements FinancePipelineLifecycleHandler
{
  readonly name = "settlement-lifecycle";

  supports(
    lifecycleContext: FinancePipelineLifecycleContext,
  ): boolean {
    const settlementMode =
      lifecycleContext.context.manifest.pipelines.settlement;

    if (
      settlementMode !== "ENABLED" &&
      settlementMode !== "CONFIGURABLE"
    ) {
      return false;
    }

    return (
      lifecycleContext.stage === "PIPELINE" &&
      (
        lifecycleContext.phase === "AFTER" ||
        lifecycleContext.phase === "FAILURE"
      )
    );
  }

  async handle(
    lifecycleContext: FinancePipelineLifecycleContext,
  ): Promise<void> {
    const db = dbFromLifecycle(lifecycleContext);

    if (!db) {
      return;
    }

    const settlementId =
      settlementIdFromLifecycle(lifecycleContext);

    if (!settlementId) {
      return;
    }

    const service =
      new SettlementLifecycleService(
        new SettlementLifecycleRepository(db),
      );

    const input = {
      tenantId:
        lifecycleContext.context.tenantId,
      financeTenantId:
        lifecycleContext.context.financeTenantId,
      organizationId:
        lifecycleContext.context.organizationId,
      financialYearId:
        lifecycleContext.context.financialYearId ?? null,

      settlementId,

      sourceEngine:
        lifecycleContext.context.sourceModule ?? null,
      sourceDocumentType:
        lifecycleContext.context.voucherCode ??
        lifecycleContext.context.eventCode,
      sourceDocumentId:
        lifecycleContext.context.sourceDocumentId ?? null,
      postingRequestId:
        postingRequestIdFromLifecycle(lifecycleContext),

      metadata: {
        lifecyclePhase:
          lifecycleContext.phase,
        lifecycleStage:
          lifecycleContext.stage,
        eventCode:
          lifecycleContext.context.eventCode,
        voucherCode:
          lifecycleContext.context.voucherCode ?? null,
      },

      userId:
        userIdFromLifecycle(lifecycleContext),
    };

    if (lifecycleContext.phase === "AFTER") {
      await service.complete(input);
      return;
    }

    await service.rollback(input);
  }
}