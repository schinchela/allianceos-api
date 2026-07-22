import {
  randomUUID,
} from "crypto";

import type {
  CreateDocumentAllocationInput,
  DocumentAllocation,
  ReverseDocumentAllocationInput,
} from "../entities";

function nowIso(): string {
  return new Date().toISOString();
}

function parseMetadata(
  value: string | null | undefined,
): Record<string, unknown> | undefined {
  if (!value) {
    return undefined;
  }

  try {
    return JSON.parse(value) as Record<string, unknown>;
  } catch {
    return undefined;
  }
}

function mapRow(
  row: Record<string, unknown>,
): DocumentAllocation {
  return {
    id: String(row.id),

    tenantId: String(row.tenant_id),
    financeTenantId: String(row.finance_tenant_id),
    organizationId: String(row.organization_id),
    financialYearId:
      row.financial_year_id as string | null,

    settlementId:
      row.settlement_id as string | null,

    allocationSequence:
      Number(row.allocation_sequence),

    sourceDocumentType:
      String(row.source_document_type),
    sourceDocumentId:
      String(row.source_document_id),
    sourceDocumentLineId:
      row.source_document_line_id as string | null,

    targetDocumentType:
      String(row.target_document_type),
    targetDocumentId:
      String(row.target_document_id),
    targetDocumentLineId:
      row.target_document_line_id as string | null,

    allocationType:
      row.allocation_type as DocumentAllocation["allocationType"],

    allocatedAmount:
      Number(row.allocated_amount ?? 0),

    sourceBalanceBefore:
      Number(row.source_balance_before ?? 0),
    sourceBalanceAfter:
      Number(row.source_balance_after ?? 0),

    targetBalanceBefore:
      Number(row.target_balance_before ?? 0),
    targetBalanceAfter:
      Number(row.target_balance_after ?? 0),

    allocationReference:
      row.allocation_reference as string | null,

    allocationStatus:
      row.allocation_status as DocumentAllocation["allocationStatus"],

    reversalOfAllocationId:
      row.reversal_of_allocation_id as string | null,

    metadata:
      parseMetadata(row.metadata_json as string | null),

    createdAt:
      String(row.created_at),
    createdBy:
      row.created_by as string | null,
    updatedAt:
      String(row.updated_at),
    updatedBy:
      row.updated_by as string | null,
  };
}

export class DocumentAllocationRepository {
  constructor(
    private readonly db: D1Database,
  ) {}
  getDatabase(): D1Database {
  return this.db;
}

  async nextSequence(
    settlementId: string | null | undefined,
    sourceDocumentType: string,
    sourceDocumentId: string,
    targetDocumentType: string,
    targetDocumentId: string,
  ): Promise<number> {
    const row = await this.db
      .prepare(
        `
        SELECT MAX(allocation_sequence) AS max_sequence
        FROM finance_document_allocations
        WHERE COALESCE(settlement_id, '') = COALESCE(?, '')
          AND source_document_type = ?
          AND source_document_id = ?
          AND target_document_type = ?
          AND target_document_id = ?
        `,
      )
      .bind(
        settlementId ?? null,
        sourceDocumentType,
        sourceDocumentId,
        targetDocumentType,
        targetDocumentId,
      )
      .first<{ max_sequence: number | null }>();

    return Number(row?.max_sequence ?? 0) + 1;
  }

  async create(
    input: CreateDocumentAllocationInput,
    userId?: string | null,
  ): Promise<DocumentAllocation> {
    const timestamp = nowIso();

    const allocationSequence =
      await this.nextSequence(
        input.settlementId ?? null,
        input.sourceDocumentType,
        input.sourceDocumentId,
        input.targetDocumentType,
        input.targetDocumentId,
      );

    const allocation: DocumentAllocation = {
      id: randomUUID(),

      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      financialYearId: input.financialYearId ?? null,

      settlementId: input.settlementId ?? null,

      allocationSequence,

      sourceDocumentType: input.sourceDocumentType,
      sourceDocumentId: input.sourceDocumentId,
      sourceDocumentLineId:
        input.sourceDocumentLineId ?? null,

      targetDocumentType: input.targetDocumentType,
      targetDocumentId: input.targetDocumentId,
      targetDocumentLineId:
        input.targetDocumentLineId ?? null,

      allocationType: input.allocationType,
      allocatedAmount: input.allocatedAmount,

      sourceBalanceBefore:
        input.sourceBalanceBefore,
      sourceBalanceAfter:
        input.sourceBalanceBefore -
        input.allocatedAmount,

      targetBalanceBefore:
        input.targetBalanceBefore,
      targetBalanceAfter:
        input.targetBalanceBefore -
        input.allocatedAmount,

      allocationReference:
        input.allocationReference ?? null,

      allocationStatus: "ACTIVE",

      reversalOfAllocationId: null,

      metadata: input.metadata,

      createdAt: timestamp,
      createdBy: userId ?? null,
      updatedAt: timestamp,
      updatedBy: userId ?? null,
    };

    await this.db
      .prepare(
        `
        INSERT INTO finance_document_allocations (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          financial_year_id,
          settlement_id,
          allocation_sequence,
          source_document_type,
          source_document_id,
          source_document_line_id,
          target_document_type,
          target_document_id,
          target_document_line_id,
          allocation_type,
          allocated_amount,
          source_balance_before,
          source_balance_after,
          target_balance_before,
          target_balance_after,
          allocation_reference,
          allocation_status,
          reversal_of_allocation_id,
          metadata_json,
          created_at,
          created_by,
          updated_at,
          updated_by
        )
        VALUES (
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?
        )
        `,
      )
      .bind(
        allocation.id,
        allocation.tenantId,
        allocation.financeTenantId,
        allocation.organizationId,
        allocation.financialYearId,
        allocation.settlementId,
        allocation.allocationSequence,
        allocation.sourceDocumentType,
        allocation.sourceDocumentId,
        allocation.sourceDocumentLineId,
        allocation.targetDocumentType,
        allocation.targetDocumentId,
        allocation.targetDocumentLineId,
        allocation.allocationType,
        allocation.allocatedAmount,
        allocation.sourceBalanceBefore,
        allocation.sourceBalanceAfter,
        allocation.targetBalanceBefore,
        allocation.targetBalanceAfter,
        allocation.allocationReference,
        allocation.allocationStatus,
        allocation.reversalOfAllocationId,
        JSON.stringify(allocation.metadata ?? {}),
        allocation.createdAt,
        allocation.createdBy,
        allocation.updatedAt,
        allocation.updatedBy,
      )
      .run();

    return allocation;
  }

  async findById(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    allocationId: string;
  }): Promise<DocumentAllocation | null> {
    const row = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_document_allocations
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        LIMIT 1
        `,
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.allocationId,
      )
      .first<Record<string, unknown>>();

    return row ? mapRow(row) : null;
  }

  async listBySettlement(
    settlementId: string,
  ): Promise<DocumentAllocation[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_document_allocations
        WHERE settlement_id = ?
        ORDER BY allocation_sequence ASC
        `,
      )
      .bind(settlementId)
      .all<Record<string, unknown>>();

    return (result.results ?? []).map(mapRow);
  }

  async listBySourceDocument(params: {
    sourceDocumentType: string;
    sourceDocumentId: string;
  }): Promise<DocumentAllocation[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_document_allocations
        WHERE source_document_type = ?
          AND source_document_id = ?
        ORDER BY allocation_sequence ASC
        `,
      )
      .bind(
        params.sourceDocumentType,
        params.sourceDocumentId,
      )
      .all<Record<string, unknown>>();

    return (result.results ?? []).map(mapRow);
  }

  async listByTargetDocument(params: {
    targetDocumentType: string;
    targetDocumentId: string;
  }): Promise<DocumentAllocation[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_document_allocations
        WHERE target_document_type = ?
          AND target_document_id = ?
        ORDER BY allocation_sequence ASC
        `,
      )
      .bind(
        params.targetDocumentType,
        params.targetDocumentId,
      )
      .all<Record<string, unknown>>();

    return (result.results ?? []).map(mapRow);
  }

  async reverse(
    input: ReverseDocumentAllocationInput,
    original: DocumentAllocation,
    userId?: string | null,
  ): Promise<DocumentAllocation> {
    const timestamp = nowIso();

    const reversal: DocumentAllocation = {
      ...original,
      id: randomUUID(),
      allocationSequence:
        await this.nextSequence(
          original.settlementId ?? null,
          original.targetDocumentType,
          original.targetDocumentId,
          original.sourceDocumentType,
          original.sourceDocumentId,
        ),
      sourceDocumentType:
        original.targetDocumentType,
      sourceDocumentId:
        original.targetDocumentId,
      sourceDocumentLineId:
        original.targetDocumentLineId ?? null,
      targetDocumentType:
        original.sourceDocumentType,
      targetDocumentId:
        original.sourceDocumentId,
      targetDocumentLineId:
        original.sourceDocumentLineId ?? null,
      sourceBalanceBefore:
        original.targetBalanceAfter,
      sourceBalanceAfter:
        original.targetBalanceAfter +
        original.allocatedAmount,
      targetBalanceBefore:
        original.sourceBalanceAfter,
      targetBalanceAfter:
        original.sourceBalanceAfter +
        original.allocatedAmount,
      allocationStatus: "ACTIVE",
      reversalOfAllocationId:
        original.id,
      metadata: {
        ...(original.metadata ?? {}),
        reversalReason: input.reason ?? null,
        reversalMetadata:
          input.metadata ?? {},
      },
      createdAt: timestamp,
      createdBy: userId ?? null,
      updatedAt: timestamp,
      updatedBy: userId ?? null,
    };

    await this.db.batch([
      this.db
        .prepare(
          `
          UPDATE finance_document_allocations
          SET allocation_status = 'REVERSED',
              updated_at = ?,
              updated_by = ?
          WHERE id = ?
          `,
        )
        .bind(
          timestamp,
          userId ?? null,
          original.id,
        ),

      this.db
        .prepare(
          `
          INSERT INTO finance_document_allocations (
            id,
            tenant_id,
            finance_tenant_id,
            organization_id,
            financial_year_id,
            settlement_id,
            allocation_sequence,
            source_document_type,
            source_document_id,
            source_document_line_id,
            target_document_type,
            target_document_id,
            target_document_line_id,
            allocation_type,
            allocated_amount,
            source_balance_before,
            source_balance_after,
            target_balance_before,
            target_balance_after,
            allocation_reference,
            allocation_status,
            reversal_of_allocation_id,
            metadata_json,
            created_at,
            created_by,
            updated_at,
            updated_by
          )
          VALUES (
            ?, ?, ?, ?, ?,
            ?, ?, ?, ?, ?,
            ?, ?, ?, ?, ?,
            ?, ?, ?, ?, ?,
            ?, ?, ?, ?, ?,
            ?, ?
          )
          `,
        )
        .bind(
          reversal.id,
          reversal.tenantId,
          reversal.financeTenantId,
          reversal.organizationId,
          reversal.financialYearId,
          reversal.settlementId,
          reversal.allocationSequence,
          reversal.sourceDocumentType,
          reversal.sourceDocumentId,
          reversal.sourceDocumentLineId,
          reversal.targetDocumentType,
          reversal.targetDocumentId,
          reversal.targetDocumentLineId,
          reversal.allocationType,
          reversal.allocatedAmount,
          reversal.sourceBalanceBefore,
          reversal.sourceBalanceAfter,
          reversal.targetBalanceBefore,
          reversal.targetBalanceAfter,
          reversal.allocationReference,
          reversal.allocationStatus,
          reversal.reversalOfAllocationId,
          JSON.stringify(reversal.metadata ?? {}),
          reversal.createdAt,
          reversal.createdBy,
          reversal.updatedAt,
          reversal.updatedBy,
        ),
    ]);

    return reversal;
  }
}