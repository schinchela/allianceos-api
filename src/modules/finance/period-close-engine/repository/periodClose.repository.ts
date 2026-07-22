import {
  BaseFinanceRepository,
  type FinanceD1Database,
} from "../../shared/base/BaseFinanceRepository";
import type {
  CreateFinancePeriodLockInput,
  FinancePeriodCloseAction,
  FinancePeriodCloseContext,
  FinancePeriodLock,
  FinancePeriodLockAudit,
  FinancePeriodLockCheckInput,
  FinancePeriodLockListFilters,
  FinancePeriodLockStatus,
} from "../entities";

interface FinancePeriodLockRow {
  id: string;
  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;
  financial_year_id: string;
  scope: FinancePeriodLock["scope"];
  period_code: string;
  from_date: string;
  to_date: string;
  status: FinancePeriodLockStatus;
  reason: string | null;
  metadata_json: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  released_by: string | null;
  released_at: string | null;
  voided_by: string | null;
  voided_at: string | null;
}

interface FinancePeriodLockAuditRow {
  id: string;
  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;
  financial_year_id: string;
  period_lock_id: string;
  action: FinancePeriodCloseAction;
  from_status: FinancePeriodLockStatus | null;
  to_status: FinancePeriodLockStatus;
  reason: string | null;
  metadata_json: string | null;
  performed_by: string | null;
  performed_at: string;
}

function id(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "")}`;
}

export class FinancePeriodCloseRepository extends BaseFinanceRepository {
  constructor(db: FinanceD1Database) {
    super(db);
  }

  async createLock(params: {
    tenantId: string;
    financeTenantId: string;
    userId: string | null;
    input: CreateFinancePeriodLockInput;
    now: string;
  }): Promise<FinancePeriodLock> {
    const lockId = id("fpl");
    const metadataJson = params.input.metadata
      ? JSON.stringify(params.input.metadata)
      : null;

    await this.run(
      `
      INSERT INTO finance_period_locks (
        id,
        tenant_id,
        finance_tenant_id,
        organization_id,
        financial_year_id,
        scope,
        period_code,
        from_date,
        to_date,
        status,
        reason,
        metadata_json,
        created_by,
        created_at,
        updated_at,
        released_by,
        released_at,
        voided_by,
        voided_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?, ?, ?, ?, NULL, NULL, NULL, NULL)
      `,
      [
        lockId,
        params.tenantId,
        params.financeTenantId,
        params.input.organizationId,
        params.input.financialYearId,
        params.input.scope,
        params.input.periodCode,
        params.input.fromDate,
        params.input.toDate,
        params.input.reason ?? null,
        metadataJson,
        params.userId,
        params.now,
        params.now,
      ],
    );

    await this.createAudit({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.input.organizationId,
      financialYearId: params.input.financialYearId,
      periodLockId: lockId,
      action: "LOCK",
      fromStatus: null,
      toStatus: "ACTIVE",
      reason: params.input.reason ?? null,
      metadataJson,
      performedBy: params.userId,
      performedAt: params.now,
    });

    const created = await this.findById({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.input.organizationId,
      id: lockId,
    });

    if (!created) {
      throw new Error("Finance period lock was created but could not be loaded.");
    }

    return created;
  }

  async listLocks(params: {
    tenantId: string;
    financeTenantId: string;
    filters: FinancePeriodLockListFilters;
  }): Promise<FinancePeriodLock[]> {
    const where: string[] = [
      "tenant_id = ?",
      "finance_tenant_id = ?",
      "organization_id = ?",
    ];

    const bindings: Array<string | number | null> = [
      params.tenantId,
      params.financeTenantId,
      params.filters.organizationId,
    ];

    if (params.filters.financialYearId) {
      where.push("financial_year_id = ?");
      bindings.push(params.filters.financialYearId);
    }

    if (params.filters.status) {
      where.push("status = ?");
      bindings.push(params.filters.status);
    }

    if (params.filters.scope) {
      where.push("scope = ?");
      bindings.push(params.filters.scope);
    }

    if (params.filters.fromDate) {
      where.push("to_date >= ?");
      bindings.push(params.filters.fromDate);
    }

    if (params.filters.toDate) {
      where.push("from_date <= ?");
      bindings.push(params.filters.toDate);
    }

    const rows = await this.all<FinancePeriodLockRow>(
      `
      SELECT *
      FROM finance_period_locks
      WHERE ${where.join(" AND ")}
      ORDER BY from_date DESC, to_date DESC, created_at DESC
      `,
      bindings,
    );

    return rows.map((row) => this.mapLock(row));
  }

  async findById(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
  }): Promise<FinancePeriodLock | null> {
    const row = await this.first<FinancePeriodLockRow>(
      `
      SELECT *
      FROM finance_period_locks
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      LIMIT 1
      `,
      [
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.id,
      ],
    );

    return row ? this.mapLock(row) : null;
  }

  async findActiveLockForDate(params: {
    tenantId: string;
    financeTenantId: string;
    input: FinancePeriodLockCheckInput;
  }): Promise<FinancePeriodLock | null> {
    const row = await this.first<FinancePeriodLockRow>(
      `
      SELECT *
      FROM finance_period_locks
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND financial_year_id = ?
        AND status = 'ACTIVE'
        AND from_date <= ?
        AND to_date >= ?
      ORDER BY from_date DESC, to_date DESC, created_at DESC
      LIMIT 1
      `,
      [
        params.tenantId,
        params.financeTenantId,
        params.input.organizationId,
        params.input.financialYearId,
        params.input.postingDate,
        params.input.postingDate,
      ],
    );

    return row ? this.mapLock(row) : null;
  }

  async updateStatus(params: {
    context: FinancePeriodCloseContext;
    organizationId: string;
    lock: FinancePeriodLock;
    action: "RELEASE" | "VOID";
    toStatus: "RELEASED" | "VOID";
    reason: string | null;
    metadata: Record<string, unknown> | null;
    now: string;
  }): Promise<FinancePeriodLock> {
    const metadataJson = params.metadata ? JSON.stringify(params.metadata) : null;

    if (params.action === "RELEASE") {
      await this.run(
        `
        UPDATE finance_period_locks
        SET status = ?,
            reason = COALESCE(?, reason),
            metadata_json = COALESCE(?, metadata_json),
            updated_at = ?,
            released_by = ?,
            released_at = ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        `,
        [
          params.toStatus,
          params.reason,
          metadataJson,
          params.now,
          params.context.userId,
          params.now,
          params.context.tenantId,
          params.context.financeTenantId,
          params.organizationId,
          params.lock.id,
        ],
      );
    } else {
      await this.run(
        `
        UPDATE finance_period_locks
        SET status = ?,
            reason = COALESCE(?, reason),
            metadata_json = COALESCE(?, metadata_json),
            updated_at = ?,
            voided_by = ?,
            voided_at = ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        `,
        [
          params.toStatus,
          params.reason,
          metadataJson,
          params.now,
          params.context.userId,
          params.now,
          params.context.tenantId,
          params.context.financeTenantId,
          params.organizationId,
          params.lock.id,
        ],
      );
    }

    await this.createAudit({
      tenantId: params.context.tenantId,
      financeTenantId: params.context.financeTenantId,
      organizationId: params.organizationId,
      financialYearId: params.lock.financialYearId,
      periodLockId: params.lock.id,
      action: params.action,
      fromStatus: params.lock.status,
      toStatus: params.toStatus,
      reason: params.reason,
      metadataJson,
      performedBy: params.context.userId,
      performedAt: params.now,
    });

    const updated = await this.findById({
      tenantId: params.context.tenantId,
      financeTenantId: params.context.financeTenantId,
      organizationId: params.organizationId,
      id: params.lock.id,
    });

    if (!updated) {
      throw new Error("Finance period lock was updated but could not be loaded.");
    }

    return updated;
  }

  async listAudit(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    periodLockId: string;
  }): Promise<FinancePeriodLockAudit[]> {
    const rows = await this.all<FinancePeriodLockAuditRow>(
      `
      SELECT *
      FROM finance_period_lock_audit
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND period_lock_id = ?
      ORDER BY performed_at DESC
      `,
      [
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.periodLockId,
      ],
    );

    return rows.map((row) => this.mapAudit(row));
  }

  private async createAudit(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
    periodLockId: string;
    action: FinancePeriodCloseAction;
    fromStatus: FinancePeriodLockStatus | null;
    toStatus: FinancePeriodLockStatus;
    reason: string | null;
    metadataJson: string | null;
    performedBy: string | null;
    performedAt: string;
  }): Promise<void> {
    await this.run(
      `
      INSERT INTO finance_period_lock_audit (
        id,
        tenant_id,
        finance_tenant_id,
        organization_id,
        financial_year_id,
        period_lock_id,
        action,
        from_status,
        to_status,
        reason,
        metadata_json,
        performed_by,
        performed_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        id("fpla"),
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.financialYearId,
        params.periodLockId,
        params.action,
        params.fromStatus,
        params.toStatus,
        params.reason,
        params.metadataJson,
        params.performedBy,
        params.performedAt,
      ],
    );
  }

  private mapLock(row: FinancePeriodLockRow): FinancePeriodLock {
    return {
      id: row.id,
      tenantId: row.tenant_id,
      financeTenantId: row.finance_tenant_id,
      organizationId: row.organization_id,
      financialYearId: row.financial_year_id,
      scope: row.scope,
      periodCode: row.period_code,
      fromDate: row.from_date,
      toDate: row.to_date,
      status: row.status,
      reason: row.reason,
      metadataJson: row.metadata_json,
      createdBy: row.created_by,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      releasedBy: row.released_by,
      releasedAt: row.released_at,
      voidedBy: row.voided_by,
      voidedAt: row.voided_at,
    };
  }

  private mapAudit(row: FinancePeriodLockAuditRow): FinancePeriodLockAudit {
    return {
      id: row.id,
      tenantId: row.tenant_id,
      financeTenantId: row.finance_tenant_id,
      organizationId: row.organization_id,
      financialYearId: row.financial_year_id,
      periodLockId: row.period_lock_id,
      action: row.action,
      fromStatus: row.from_status,
      toStatus: row.to_status,
      reason: row.reason,
      metadataJson: row.metadata_json,
      performedBy: row.performed_by,
      performedAt: row.performed_at,
    };
  }
}