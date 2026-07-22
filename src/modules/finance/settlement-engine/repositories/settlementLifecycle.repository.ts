import {
  randomUUID,
} from "crypto";

import type {
  RecordSettlementLifecycleEventInput,
} from "../entities";

export class SettlementLifecycleRepository {
  constructor(
    private readonly db: D1Database,
  ) {}

  async hasEvent(params: {
    settlementId: string;
    eventType: string;
  }): Promise<boolean> {
    const row = await this.db
      .prepare(
        `
        SELECT id
        FROM finance_settlement_lifecycle_events
        WHERE settlement_id = ?
          AND event_type = ?
        LIMIT 1
        `,
      )
      .bind(
        params.settlementId,
        params.eventType,
      )
      .first<{ id: string }>();

    return Boolean(row);
  }

  async record(
    input: RecordSettlementLifecycleEventInput,
  ): Promise<void> {
    const alreadyExists =
      await this.hasEvent({
        settlementId: input.settlementId,
        eventType: input.eventType,
      });

    if (alreadyExists) {
      return;
    }

    await this.db
      .prepare(
        `
        INSERT INTO finance_settlement_lifecycle_events (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          financial_year_id,
          settlement_id,
          event_type,
          source_engine,
          source_document_type,
          source_document_id,
          posting_request_id,
          metadata_json,
          created_at,
          created_by
        )
        VALUES (
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?
        )
        `,
      )
      .bind(
        randomUUID(),

        input.tenantId,
        input.financeTenantId,
        input.organizationId,
        input.financialYearId ?? null,

        input.settlementId,
        input.eventType,

        input.sourceEngine ?? null,
        input.sourceDocumentType ?? null,
        input.sourceDocumentId ?? null,
        input.postingRequestId ?? null,

        JSON.stringify(input.metadata ?? {}),

        new Date().toISOString(),
        input.userId ?? null,
      )
      .run();
  }
}