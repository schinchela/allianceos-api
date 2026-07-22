import {
  randomUUID,
} from "crypto";

import type {
  FinancePipelineExecution,
} from "../../../entities";

import type {
  FinancePipelineExecutionContext,
} from "../../entities";

import type {
  FinancePipelineObservabilityRecorder,
  FinancePipelineObservabilitySnapshot,
} from "../entities";

function dbFromContext(
  context: FinancePipelineExecutionContext,
): D1Database | null {
  return (
    context.metadata?.db as D1Database | undefined
  ) ?? null;
}

export class D1FinancePipelineObservabilityRecorder
  implements FinancePipelineObservabilityRecorder
{
  readonly name = "d1-finance-pipeline-observability-recorder";

  supports(
    context: FinancePipelineExecutionContext,
  ): boolean {
    return Boolean(dbFromContext(context));
  }

  async record(
    context: FinancePipelineExecutionContext,
    _execution: FinancePipelineExecution,
    snapshot: FinancePipelineObservabilitySnapshot,
  ): Promise<void> {
    const db = dbFromContext(context);

    if (!db) {
      return;
    }

    await db
      .prepare(
        `
        INSERT INTO finance_pipeline_observability (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          financial_year_id,
          event_code,
          voucher_code,
          source_module,
          source_document_id,
          source_document_number,
          success,
          started_at,
          finished_at,
          duration_ms,
          failed_pipelines_json,
          skipped_pipelines_json,
          timings_json,
          metadata_json,
          created_at
        )
        VALUES (
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?, ?, ?,
          ?
        )
        `,
      )
      .bind(
        randomUUID(),

        context.tenantId,
        context.financeTenantId,
        context.organizationId,
        context.financialYearId ?? null,

        snapshot.eventCode,
        snapshot.voucherCode ?? null,
        snapshot.sourceModule ?? null,
        snapshot.sourceDocumentId ?? null,
        snapshot.sourceDocumentNumber ?? null,

        snapshot.success ? 1 : 0,
        snapshot.startedAt,
        snapshot.finishedAt,
        snapshot.durationMs,

        JSON.stringify(snapshot.failedPipelines),
        JSON.stringify(snapshot.skippedPipelines),
        JSON.stringify(snapshot.timings),
        JSON.stringify(snapshot.metadata ?? {}),

        new Date().toISOString(),
      )
      .run();
  }
}