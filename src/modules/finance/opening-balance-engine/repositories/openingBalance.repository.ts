import {
  BaseFinanceRepository,
  type FinanceD1Database,
} from "../../shared/base/BaseFinanceRepository";

import type {
  OpeningBalanceBatch,
  OpeningBalanceBatchStatus,
  OpeningBalanceEvent,
  OpeningBalanceLine,
  OpeningBalanceSummary,
} from "../entities/openingBalance.types";

type BatchRow = {
  id: string;
  tenant_id: string;
  organization_id: string;
  financial_year_id: string;
  batch_number: string;
  opening_date: string | null;
  status: OpeningBalanceBatchStatus;
  total_debit: number;
  total_credit: number;
  difference: number;
  remarks: string | null;
  validated_at: string | null;
  validated_by: string | null;
  posted_at: string | null;
  posted_by: string | null;
  created_at: string;
  created_by: string | null;
  updated_at: string | null;
  updated_by: string | null;
  deleted_at: string | null;
  deleted_by: string | null;
  version: number;
};

type LineRow = {
  id: string;
  batch_id: string;
  account_id: string;
  party_id: string | null;
  debit: number;
  credit: number;
  remarks: string | null;
  created_at: string;
  created_by: string | null;
  updated_at: string | null;
  updated_by: string | null;
  version: number;
};

type EventRow = {
  id: string;
  batch_id: string;
  event_name: string;
  event_payload: string | null;
  occurred_at: string;
  occurred_by: string | null;
};

export interface CreateOpeningBalanceBatchRecord {
  id: string;
  tenantId: string;
  organizationId: string;
  financialYearId: string;
  batchNumber: string;
  openingDate: string | null;
  remarks: string | null;
  createdBy: string | null;
  now: string;
}

export interface UpdateOpeningBalanceBatchRecord {
  id: string;
  tenantId: string;
  organizationId: string;
  openingDate: string | null;
  remarks: string | null;
  updatedBy: string | null;
  now: string;
}

export interface CreateOpeningBalanceLineRecord {
  id: string;
  batchId: string;
  accountId: string;
  partyId: string | null;
  debit: number;
  credit: number;
  remarks: string | null;
  createdBy: string | null;
  now: string;
}

export interface UpdateOpeningBalanceLineRecord {
  id: string;
  batchId: string;
  accountId: string;
  partyId: string | null;
  debit: number;
  credit: number;
  remarks: string | null;
  updatedBy: string | null;
  now: string;
}

export interface CreateOpeningBalanceEventRecord {
  id: string;
  batchId: string;
  eventName: string;
  eventPayload: string | null;
  occurredAt: string;
  occurredBy: string | null;
}

function mapBatch(row: BatchRow): OpeningBalanceBatch {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    organizationId: row.organization_id,
    financialYearId: row.financial_year_id,
    batchNumber: row.batch_number,
    openingDate: row.opening_date,
    status: row.status,
    totalDebit: Number(row.total_debit || 0),
    totalCredit: Number(row.total_credit || 0),
    difference: Number(row.difference || 0),
    remarks: row.remarks,
    validatedAt: row.validated_at,
    validatedBy: row.validated_by,
    postedAt: row.posted_at,
    postedBy: row.posted_by,
    createdAt: row.created_at,
    createdBy: row.created_by,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
    deletedAt: row.deleted_at,
    deletedBy: row.deleted_by,
    version: Number(row.version || 1),
  };
}

function mapLine(row: LineRow): OpeningBalanceLine {
  return {
    id: row.id,
    batchId: row.batch_id,
    accountId: row.account_id,
    partyId: row.party_id,
    debit: Number(row.debit || 0),
    credit: Number(row.credit || 0),
    remarks: row.remarks,
    createdAt: row.created_at,
    createdBy: row.created_by,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
    version: Number(row.version || 1),
  };
}

function mapEvent(row: EventRow): OpeningBalanceEvent {
  return {
    id: row.id,
    batchId: row.batch_id,
    eventName: row.event_name,
    eventPayload: row.event_payload,
    occurredAt: row.occurred_at,
    occurredBy: row.occurred_by,
  };
}

export class OpeningBalanceRepository extends BaseFinanceRepository {
  constructor(db: FinanceD1Database) {
    super(db);
  }
  async createBatch(record: CreateOpeningBalanceBatchRecord): Promise<void> {
    await this.run(
      `
      INSERT INTO finance_opening_balance_batches (
        id,
        tenant_id,
        organization_id,
        financial_year_id,
        batch_number,
        opening_date,
        status,
        total_debit,
        total_credit,
        difference,
        remarks,
        created_at,
        created_by,
        updated_at,
        updated_by
      )
      VALUES (?, ?, ?, ?, ?, ?, 'DRAFT', 0, 0, 0, ?, ?, ?, ?, ?)
      `,
      [
        record.id,
        record.tenantId,
        record.organizationId,
        record.financialYearId,
        record.batchNumber,
        record.openingDate,
        record.remarks,
        record.now,
        record.createdBy,
        record.now,
        record.createdBy,
      ],
    );
  }

  async getBatchById(
    tenantId: string,
    organizationId: string,
    batchId: string,
  ): Promise<OpeningBalanceBatch | null> {
    const row = await this.first<BatchRow>(
      `
      SELECT *
      FROM finance_opening_balance_batches
      WHERE tenant_id = ?
        AND organization_id = ?
        AND id = ?
        AND deleted_at IS NULL
      LIMIT 1
      `,
      [tenantId, organizationId, batchId],
    );

    return row ? mapBatch(row) : null;
  }

  async findBatchByFinancialYear(
    tenantId: string,
    organizationId: string,
    financialYearId: string,
  ): Promise<OpeningBalanceBatch | null> {
    const row = await this.first<BatchRow>(
      `
      SELECT *
      FROM finance_opening_balance_batches
      WHERE tenant_id = ?
        AND organization_id = ?
        AND financial_year_id = ?
        AND deleted_at IS NULL
      LIMIT 1
      `,
      [tenantId, organizationId, financialYearId],
    );

    return row ? mapBatch(row) : null;
  }

  async listBatches(
    tenantId: string,
    organizationId: string,
  ): Promise<OpeningBalanceBatch[]> {
    const rows = await this.all<BatchRow>(
      `
      SELECT *
      FROM finance_opening_balance_batches
      WHERE tenant_id = ?
        AND organization_id = ?
        AND deleted_at IS NULL
      ORDER BY created_at DESC
      `,
      [tenantId, organizationId],
    );

    return rows.map(mapBatch);
  }

  async updateBatch(record: UpdateOpeningBalanceBatchRecord): Promise<void> {
    await this.run(
      `
      UPDATE finance_opening_balance_batches
      SET
        opening_date = ?,
        remarks = ?,
        updated_at = ?,
        updated_by = ?,
        version = version + 1
      WHERE tenant_id = ?
        AND organization_id = ?
        AND id = ?
        AND deleted_at IS NULL
      `,
      [
        record.openingDate,
        record.remarks,
        record.now,
        record.updatedBy,
        record.tenantId,
        record.organizationId,
        record.id,
      ],
    );
  }

  async deleteDraftBatch(
  tenantId: string,
  organizationId: string,
  batchId: string,
  userId: string | null,
  now: string,
): Promise<void> {
  await this.run(
    `
    UPDATE finance_opening_balance_batches
    SET
      deleted_at = ?,
      deleted_by = ?,
      updated_at = ?,
      updated_by = ?,
      version = version + 1
    WHERE tenant_id = ?
      AND organization_id = ?
      AND id = ?
      AND status = 'DRAFT'
      AND deleted_at IS NULL
    `,
    [
      now,
      userId,
      now,
      userId,
      tenantId,
      organizationId,
      batchId,
    ],
  );
}

  async updateBatchTotals(
  tenantId: string,
  organizationId: string,
  batchId: string,
  totalDebit: number,
  totalCredit: number,
  difference: number,
  userId: string | null,
  now: string,
): Promise<void> {
  await this.run(
    `
    UPDATE finance_opening_balance_batches
    SET
      total_debit = ?,
      total_credit = ?,
      difference = ?,
      updated_at = ?,
      updated_by = ?,
      version = version + 1
    WHERE tenant_id = ?
      AND organization_id = ?
      AND id = ?
      AND deleted_at IS NULL
    `,
    [
      totalDebit,
      totalCredit,
      difference,
      now,
      userId,
      tenantId,
      organizationId,
      batchId,
    ],
  );
}

  async markValidated(
  tenantId: string,
  organizationId: string,
  batchId: string,
  userId: string | null,
  now: string,
): Promise<void> {
  await this.run(
    `
    UPDATE finance_opening_balance_batches
    SET
      status = 'VALIDATED',
      validated_at = ?,
      validated_by = ?,
      updated_at = ?,
      updated_by = ?,
      version = version + 1
    WHERE tenant_id = ?
      AND organization_id = ?
      AND id = ?
      AND deleted_at IS NULL
    `,
    [
      now,
      userId,
      now,
      userId,
      tenantId,
      organizationId,
      batchId,
    ],
  );
}

  async markPosted(
  tenantId: string,
  organizationId: string,
  batchId: string,
  userId: string | null,
  now: string,
): Promise<void> {
  await this.run(
    `
    UPDATE finance_opening_balance_batches
    SET
      status = 'POSTED',
      posted_at = ?,
      posted_by = ?,
      updated_at = ?,
      updated_by = ?,
      version = version + 1
    WHERE tenant_id = ?
      AND organization_id = ?
      AND id = ?
      AND deleted_at IS NULL
    `,
    [
      now,
      userId,
      now,
      userId,
      tenantId,
      organizationId,
      batchId,
    ],
  );
}

  async createLine(record: CreateOpeningBalanceLineRecord): Promise<void> {
    await this.run(
      `
      INSERT INTO finance_opening_balance_lines (
        id,
        batch_id,
        account_id,
        party_id,
        debit,
        credit,
        remarks,
        created_at,
        created_by,
        updated_at,
        updated_by
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        record.id,
        record.batchId,
        record.accountId,
        record.partyId,
        record.debit,
        record.credit,
        record.remarks,
        record.now,
        record.createdBy,
        record.now,
        record.createdBy,
      ],
    );
  }

  async updateLine(record: UpdateOpeningBalanceLineRecord): Promise<void> {
    await this.run(
      `
      UPDATE finance_opening_balance_lines
      SET
        account_id = ?,
        party_id = ?,
        debit = ?,
        credit = ?,
        remarks = ?,
        updated_at = ?,
        updated_by = ?,
        version = version + 1
      WHERE id = ?
        AND batch_id = ?
      `,
      [
        record.accountId,
        record.partyId,
        record.debit,
        record.credit,
        record.remarks,
        record.now,
        record.updatedBy,
        record.id,
        record.batchId,
      ],
    );
  }

  async deleteLine(batchId: string, lineId: string): Promise<void> {
    await this.run(
      `
      DELETE FROM finance_opening_balance_lines
      WHERE batch_id = ?
        AND id = ?
      `,
      [batchId, lineId],
    );
  }

  async listLines(batchId: string): Promise<OpeningBalanceLine[]> {
    const rows = await this.all<LineRow>(
      `
      SELECT *
      FROM finance_opening_balance_lines
      WHERE batch_id = ?
      ORDER BY created_at ASC
      `,
      [batchId],
    );

    return rows.map(mapLine);
  }

  async calculateTotals(batchId: string): Promise<OpeningBalanceSummary> {
    const row = await this.first<{
      total_debit: number;
      total_credit: number;
      line_count: number;
    }>(
      `
      SELECT
        COALESCE(SUM(debit), 0) AS total_debit,
        COALESCE(SUM(credit), 0) AS total_credit,
        COUNT(*) AS line_count
      FROM finance_opening_balance_lines
      WHERE batch_id = ?
      `,
      [batchId],
    );

    const totalDebit = Number(row?.total_debit || 0);
    const totalCredit = Number(row?.total_credit || 0);

    return {
      totalDebit,
      totalCredit,
      difference: totalDebit - totalCredit,
      lineCount: Number(row?.line_count || 0),
    };
  }

  async getFinancialYear(tenantId:string, financeTenantId:string, organizationId:string, financialYearId:string): Promise<{start_date:string;end_date:string;status:string;is_locked:number}|null> {
    return this.first(`SELECT start_date, end_date, status, is_locked FROM finance_financial_years WHERE tenant_id=? AND finance_tenant_id=? AND organization_id=? AND id=? LIMIT 1`, [tenantId, financeTenantId, organizationId, financialYearId]);
  }

  async createEvent(record: CreateOpeningBalanceEventRecord): Promise<void> {
    await this.run(
      `
      INSERT INTO finance_opening_balance_events (
        id,
        batch_id,
        event_name,
        event_payload,
        occurred_at,
        occurred_by
      )
      VALUES (?, ?, ?, ?, ?, ?)
      `,
      [
        record.id,
        record.batchId,
        record.eventName,
        record.eventPayload,
        record.occurredAt,
        record.occurredBy,
      ],
    );
  }

  async listEvents(batchId: string): Promise<OpeningBalanceEvent[]> {
    const rows = await this.all<EventRow>(
      `
      SELECT *
      FROM finance_opening_balance_events
      WHERE batch_id = ?
      ORDER BY occurred_at DESC
      `,
      [batchId],
    );

    return rows.map(mapEvent);
  }
}