import { randomUUID } from "crypto";

import type {
  CompleteSettlementIdempotencyInput,
  FailSettlementIdempotencyInput,
  ReserveSettlementIdempotencyInput,
  SettlementIdempotencyRecord,
} from "../entities";

function nowIso(): string {
  return new Date().toISOString();
}

function parseJson(
  value: string | null | undefined,
): Record<string, unknown> | null {
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function mapRow(
  row: Record<string, unknown>,
): SettlementIdempotencyRecord {
  return {
    id: String(row.id),

    tenantId: String(row.tenant_id),
    financeTenantId: String(row.finance_tenant_id),
    organizationId: String(row.organization_id),

    endpoint: String(row.endpoint),
    idempotencyKey: String(row.idempotency_key),

    requestHash: row.request_hash as string | null,
    status: row.status as SettlementIdempotencyRecord["status"],

    response: parseJson(row.response_json as string | null),
    error: parseJson(row.error_json as string | null),

    expiresAt: row.expires_at as string | null,

    createdAt: String(row.created_at),
    createdBy: row.created_by as string | null,
    updatedAt: String(row.updated_at),
    updatedBy: row.updated_by as string | null,
  };
}

export class SettlementIdempotencyRepository {
  constructor(private readonly db: D1Database) {}

  async find(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    endpoint: string;
    idempotencyKey: string;
  }): Promise<SettlementIdempotencyRecord | null> {
    const row = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_settlement_idempotency_keys
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND endpoint = ?
          AND idempotency_key = ?
        LIMIT 1
        `,
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.endpoint,
        params.idempotencyKey,
      )
      .first<Record<string, unknown>>();

    return row ? mapRow(row) : null;
  }

  async reserve(
    input: ReserveSettlementIdempotencyInput,
  ): Promise<SettlementIdempotencyRecord> {
    const existing = await this.find(input);

    if (existing) {
      return existing;
    }

    const timestamp = nowIso();

    const record: SettlementIdempotencyRecord = {
      id: randomUUID(),

      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,

      endpoint: input.endpoint,
      idempotencyKey: input.idempotencyKey,

      requestHash: input.requestHash ?? null,
      status: "RESERVED",

      response: null,
      error: null,

      expiresAt: input.expiresAt ?? null,

      createdAt: timestamp,
      createdBy: input.userId ?? null,
      updatedAt: timestamp,
      updatedBy: input.userId ?? null,
    };

    await this.db
      .prepare(
        `
        INSERT INTO finance_settlement_idempotency_keys (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          endpoint,
          idempotency_key,
          request_hash,
          status,
          response_json,
          error_json,
          expires_at,
          created_at,
          created_by,
          updated_at,
          updated_by
        )
        VALUES (
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?
        )
        `,
      )
      .bind(
        record.id,
        record.tenantId,
        record.financeTenantId,
        record.organizationId,
        record.endpoint,
        record.idempotencyKey,
        record.requestHash,
        record.status,
        null,
        null,
        record.expiresAt,
        record.createdAt,
        record.createdBy,
        record.updatedAt,
        record.updatedBy,
      )
      .run();

    return record;
  }

  async complete(
    input: CompleteSettlementIdempotencyInput,
  ): Promise<void> {
    await this.db
      .prepare(
        `
        UPDATE finance_settlement_idempotency_keys
        SET status = 'COMPLETED',
            response_json = ?,
            error_json = NULL,
            updated_at = ?,
            updated_by = ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND endpoint = ?
          AND idempotency_key = ?
        `,
      )
      .bind(
        JSON.stringify(input.response),
        nowIso(),
        input.userId ?? null,
        input.tenantId,
        input.financeTenantId,
        input.organizationId,
        input.endpoint,
        input.idempotencyKey,
      )
      .run();
  }

  async fail(
    input: FailSettlementIdempotencyInput,
  ): Promise<void> {
    await this.db
      .prepare(
        `
        UPDATE finance_settlement_idempotency_keys
        SET status = 'FAILED',
            error_json = ?,
            updated_at = ?,
            updated_by = ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND endpoint = ?
          AND idempotency_key = ?
        `,
      )
      .bind(
        JSON.stringify(input.error),
        nowIso(),
        input.userId ?? null,
        input.tenantId,
        input.financeTenantId,
        input.organizationId,
        input.endpoint,
        input.idempotencyKey,
      )
      .run();
  }
}