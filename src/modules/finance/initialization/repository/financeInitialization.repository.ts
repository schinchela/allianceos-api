import { BaseFinanceRepository } from "../../shared/base/BaseFinanceRepository";
import {
  mapFinanceInitializationRunRow,
  type FinanceInitializationRunEntity,
  type FinanceInitializationRunRow,
  type FinanceInitializationRunStatus,
  type FinanceInitializationRunType,
} from "../entities/initializationRun.entity";

export interface CreateInitializationRunRecord {
  id: string;
  financeTenantId: string;
  organizationId: string;
  runType: FinanceInitializationRunType;
  userId: string | null;
  now: string;
}

export class FinanceInitializationRepository extends BaseFinanceRepository {
  constructor(db: D1Database) {
    super(db);
  }

  async resolveFinanceContext(
    tenantCode: string,
    organizationId: string,
  ): Promise<{
    financeTenantId: string;
    organizationId: string;
  }> {
    const context = await this.resolveContext(tenantCode, organizationId);

    return {
      financeTenantId: context.tenant.financeTenantId,
      organizationId: context.organization.organizationId,
    };
  }

  async createRun(record: CreateInitializationRunRecord): Promise<FinanceInitializationRunEntity> {
    await this.run(
      `INSERT INTO finance_initialization_runs (
        id, finance_tenant_id, organization_id, run_type, status,
        started_at, created_at, created_by, updated_at, updated_by, version
      ) VALUES (?, ?, ?, ?, 'STARTED', ?, ?, ?, ?, ?, 1)`,
      [
        record.id,
        record.financeTenantId,
        record.organizationId,
        record.runType,
        record.now,
        record.now,
        record.userId,
        record.now,
        record.userId,
      ],
    );

    const created = await this.findRunById(record.id);
    return this.ensureFound(created, "Unable to read created initialization run.");
  }

  async completeRun(record: {
    runId: string;
    userId: string | null;
    now: string;
  }): Promise<FinanceInitializationRunEntity> {
    await this.run(
      `UPDATE finance_initialization_runs
       SET status = 'COMPLETED',
           completed_at = ?,
           updated_at = ?,
           updated_by = ?,
           version = version + 1
       WHERE id = ?`,
      [record.now, record.now, record.userId, record.runId],
    );

    const updated = await this.findRunById(record.runId);
    return this.ensureFound(updated, "Unable to read completed initialization run.");
  }

  async failRun(record: {
    runId: string;
    errorMessage: string;
    userId: string | null;
    now: string;
  }): Promise<FinanceInitializationRunEntity> {
    await this.run(
      `UPDATE finance_initialization_runs
       SET status = 'FAILED',
           completed_at = ?,
           error_message = ?,
           updated_at = ?,
           updated_by = ?,
           version = version + 1
       WHERE id = ?`,
      [record.now, record.errorMessage, record.now, record.userId, record.runId],
    );

    const updated = await this.findRunById(record.runId);
    return this.ensureFound(updated, "Unable to read failed initialization run.");
  }

  async findRunById(runId: string): Promise<FinanceInitializationRunEntity | null> {
    const row = await this.first<FinanceInitializationRunRow>(
      `SELECT *
       FROM finance_initialization_runs
       WHERE id = ?`,
      [runId],
    );

    return row ? mapFinanceInitializationRunRow(row) : null;
  }

  async listRuns(
    financeTenantId: string,
    organizationId: string,
    limit: number,
  ): Promise<FinanceInitializationRunEntity[]> {
    const rows = await this.all<FinanceInitializationRunRow>(
      `SELECT *
       FROM finance_initialization_runs
       WHERE finance_tenant_id = ?
         AND organization_id = ?
       ORDER BY started_at DESC
       LIMIT ?`,
      [financeTenantId, organizationId, limit],
    );

    return rows.map(mapFinanceInitializationRunRow);
  }

  async findLatestRun(
    financeTenantId: string,
    organizationId: string,
  ): Promise<FinanceInitializationRunEntity | null> {
    const row = await this.first<FinanceInitializationRunRow>(
      `SELECT *
       FROM finance_initialization_runs
       WHERE finance_tenant_id = ?
         AND organization_id = ?
       ORDER BY started_at DESC
       LIMIT 1`,
      [financeTenantId, organizationId],
    );

    return row ? mapFinanceInitializationRunRow(row) : null;
  }

  async countAccountGroups(
  financeTenantId: string,
  organizationId: string,
): Promise<number> {
  const row = await this.first<{ total: number }>(
    `SELECT COUNT(*) AS total
     FROM finance_account_groups
     WHERE finance_tenant_id = ?
       AND organization_id = ?`,
    [financeTenantId, organizationId],
  );

  return Number(row?.total ?? 0);
}

async countAccounts(
  financeTenantId: string,
  organizationId: string,
): Promise<number> {
  const row = await this.first<{ total: number }>(
    `SELECT COUNT(*) AS total
     FROM finance_accounts
     WHERE finance_tenant_id = ?
       AND organization_id = ?`,
    [financeTenantId, organizationId],
  );

  return Number(row?.total ?? 0);
}

async countVoucherTypes(
  financeTenantId: string,
  organizationId: string,
): Promise<number> {
  const row = await this.first<{ total: number }>(
    `SELECT COUNT(*) AS total
     FROM finance_voucher_types
     WHERE finance_tenant_id = ?
       AND organization_id = ?`,
    [financeTenantId, organizationId],
  );

  return Number(row?.total ?? 0);
}

async countNumberSeries(
  financeTenantId: string,
  organizationId: string,
): Promise<number> {
  try {
    const row = await this.first<{ total: number }>(
      `SELECT COUNT(*) AS total
       FROM finance_number_series
       WHERE finance_tenant_id = ?
         AND organization_id = ?`,
      [financeTenantId, organizationId],
    );

    return Number(row?.total ?? 0);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    if (message.includes("no such table: finance_number_series")) {
      return 0;
    }

    throw error;
  }
}

  async updateRunStatus(record: {
    runId: string;
    status: FinanceInitializationRunStatus;
    errorMessage?: string | null;
    userId: string | null;
    now: string;
  }): Promise<FinanceInitializationRunEntity> {
    await this.run(
      `UPDATE finance_initialization_runs
       SET status = ?,
           error_message = ?,
           completed_at = CASE
             WHEN ? IN ('COMPLETED', 'FAILED') THEN ?
             ELSE completed_at
           END,
           updated_at = ?,
           updated_by = ?,
           version = version + 1
       WHERE id = ?`,
      [
        record.status,
        record.errorMessage ?? null,
        record.status,
        record.now,
        record.now,
        record.userId,
        record.runId,
      ],
    );

    const updated = await this.findRunById(record.runId);
    return this.ensureFound(updated, "Unable to read updated initialization run.");
  }
}