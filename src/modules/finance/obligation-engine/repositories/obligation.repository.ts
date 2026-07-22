import {
  BaseFinanceRepository,
  type FinanceD1Database,
} from "../../shared/base/BaseFinanceRepository";
import type {
  Obligation,
  ObligationListFilter,
} from "../entities";

type ObligationRow = {
  id: string;
  version: number;
  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;
  financial_year_id: string;
  owner_engine: string;
  owner_document_type: string;
  owner_document_id: string;
  source_engine: string;
  source_document_type: string;
  source_document_id: string;
  source_document_line_id: string | null;
  obligation_type: Obligation["obligationType"];
  party_id: string | null;
  account_id: string | null;
  document_date: string;
  due_date: string | null;
  currency_code: string;
  exchange_rate: number;
  original_amount: number;
  settled_amount: number;
  outstanding_amount: number;
  status: Obligation["status"];
  metadata: string | null;
  created_at: string;
  created_by: string | null;
  updated_at: string | null;
  updated_by: string | null;
  closed_at: string | null;
  closed_by: string | null;
  cancelled_at: string | null;
  cancelled_by: string | null;
};

export class ObligationRepository extends BaseFinanceRepository {
  constructor(db: FinanceD1Database) {
    super(db);
  }

  private mapRow(row: ObligationRow): Obligation {
    return {
      id: row.id,
      version: row.version,
      tenantId: row.tenant_id,
      financeTenantId: row.finance_tenant_id,
      organizationId: row.organization_id,
      financialYearId: row.financial_year_id,
      ownerEngine: row.owner_engine,
      ownerDocumentType: row.owner_document_type,
      ownerDocumentId: row.owner_document_id,
      sourceEngine: row.source_engine,
      sourceDocumentType: row.source_document_type,
      sourceDocumentId: row.source_document_id,
      sourceDocumentLineId: row.source_document_line_id,
      obligationType: row.obligation_type,
      partyId: row.party_id,
      accountId: row.account_id,
      documentDate: row.document_date,
      dueDate: row.due_date,
      currencyCode: row.currency_code,
      exchangeRate: Number(row.exchange_rate),
      originalAmount: Number(row.original_amount),
      settledAmount: Number(row.settled_amount),
      outstandingAmount: Number(row.outstanding_amount),
      status: row.status,
      metadata: row.metadata,
      createdAt: row.created_at,
      createdBy: row.created_by,
      updatedAt: row.updated_at,
      updatedBy: row.updated_by,
      closedAt: row.closed_at,
      closedBy: row.closed_by,
      cancelledAt: row.cancelled_at,
      cancelledBy: row.cancelled_by,
    };
  }

  async createObligation(obligation: Obligation): Promise<void> {
    await this.run(
      `
      INSERT INTO obligations (
        id, version, tenant_id, finance_tenant_id, organization_id,
        financial_year_id, owner_engine, owner_document_type,
        owner_document_id, source_engine, source_document_type,
        source_document_id, source_document_line_id, obligation_type,
        party_id, account_id, document_date, due_date, currency_code,
        exchange_rate, original_amount, settled_amount, outstanding_amount,
        status, metadata, created_at, created_by, updated_at, updated_by,
        closed_at, closed_by, cancelled_at, cancelled_by
      )
      VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      )
      `,
      [
        obligation.id,
        obligation.version,
        obligation.tenantId,
        obligation.financeTenantId,
        obligation.organizationId,
        obligation.financialYearId,
        obligation.ownerEngine,
        obligation.ownerDocumentType,
        obligation.ownerDocumentId,
        obligation.sourceEngine,
        obligation.sourceDocumentType,
        obligation.sourceDocumentId,
        obligation.sourceDocumentLineId,
        obligation.obligationType,
        obligation.partyId,
        obligation.accountId,
        obligation.documentDate,
        obligation.dueDate,
        obligation.currencyCode,
        obligation.exchangeRate,
        obligation.originalAmount,
        obligation.settledAmount,
        obligation.outstandingAmount,
        obligation.status,
        obligation.metadata,
        obligation.createdAt,
        obligation.createdBy,
        obligation.updatedAt,
        obligation.updatedBy,
        obligation.closedAt,
        obligation.closedBy,
        obligation.cancelledAt,
        obligation.cancelledBy,
      ],
    );
  }

  async updateObligation(obligation: Obligation): Promise<void> {
    await this.run(
      `
      UPDATE obligations
      SET
        version = ?,
        settled_amount = ?,
        outstanding_amount = ?,
        status = ?,
        metadata = ?,
        updated_at = ?,
        updated_by = ?,
        closed_at = ?,
        closed_by = ?,
        cancelled_at = ?,
        cancelled_by = ?
      WHERE finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      `,
      [
        obligation.version,
        obligation.settledAmount,
        obligation.outstandingAmount,
        obligation.status,
        obligation.metadata,
        obligation.updatedAt,
        obligation.updatedBy,
        obligation.closedAt,
        obligation.closedBy,
        obligation.cancelledAt,
        obligation.cancelledBy,
        obligation.financeTenantId,
        obligation.organizationId,
        obligation.id,
      ],
    );
  }

  async getObligation(params: {
    financeTenantId: string;
    organizationId: string;
    obligationId: string;
  }): Promise<Obligation | null> {
    const row = await this.first<ObligationRow>(
      `
      SELECT *
      FROM obligations
      WHERE finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      LIMIT 1
      `,
      [
        params.financeTenantId,
        params.organizationId,
        params.obligationId,
      ],
    );

    return row ? this.mapRow(row) : null;
  }

  async applySettlement(params: {
    financeTenantId: string;
    organizationId: string;
    obligationId: string;
    settledAmountDelta: number;
    userId: string | null;
    now: string;
  }): Promise<Obligation> {
    const obligation = await this.getObligation({
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      obligationId: params.obligationId,
    });

    if (!obligation) {
      throw new Error("Obligation not found.");
    }

    if (obligation.status === "CANCELLED") {
      throw new Error("Cancelled obligation cannot be settled.");
    }

    if (obligation.status === "SETTLED") {
      throw new Error("Obligation is already settled.");
    }

    const delta = Number(params.settledAmountDelta);

    if (!Number.isFinite(delta) || delta <= 0) {
      throw new Error("Settlement amount must be greater than zero.");
    }

    if (delta > obligation.outstandingAmount) {
      throw new Error("Settlement amount cannot exceed outstanding amount.");
    }

    const outstandingAmount = Math.max(
      0,
      Number((obligation.outstandingAmount - delta).toFixed(2)),
    );

    const updated: Obligation = {
      ...obligation,
      version: obligation.version + 1,
      settledAmount: Number((obligation.settledAmount + delta).toFixed(2)),
      outstandingAmount,
      status: outstandingAmount === 0 ? "SETTLED" : "PARTIALLY_SETTLED",
      updatedAt: params.now,
      updatedBy: params.userId,
      closedAt: outstandingAmount === 0 ? params.now : null,
      closedBy: outstandingAmount === 0 ? params.userId : null,
    };

    await this.updateObligation(updated);

    return updated;
  }

  async reverseSettlement(params: {
    financeTenantId: string;
    organizationId: string;
    obligationId: string;
    settledAmountDelta: number;
    userId: string | null;
    now: string;
  }): Promise<Obligation> {
    const obligation = await this.getObligation({
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      obligationId: params.obligationId,
    });

    if (!obligation) {
      throw new Error("Obligation not found.");
    }

    const delta = Number(params.settledAmountDelta);

    if (!Number.isFinite(delta) || delta <= 0) {
      throw new Error("Reversal amount must be greater than zero.");
    }

    const settledAmount = Math.max(
      0,
      Number((obligation.settledAmount - delta).toFixed(2)),
    );

    const outstandingAmount = Math.min(
      obligation.originalAmount,
      Number((obligation.outstandingAmount + delta).toFixed(2)),
    );

    const updated: Obligation = {
      ...obligation,
      version: obligation.version + 1,
      settledAmount,
      outstandingAmount,
      status:
        outstandingAmount === obligation.originalAmount
          ? "OPEN"
          : "PARTIALLY_SETTLED",
      updatedAt: params.now,
      updatedBy: params.userId,
      closedAt: null,
      closedBy: null,
    };

    await this.updateObligation(updated);

    return updated;
  }

  async listObligations(params: {
    financeTenantId: string;
    organizationId: string;
    filters: ObligationListFilter;
  }): Promise<Obligation[]> {
    const where = ["finance_tenant_id = ?", "organization_id = ?"];
    const bindings: Array<string | number | null> = [
      params.financeTenantId,
      params.organizationId,
    ];

    if (params.filters.financialYearId) {
      where.push("financial_year_id = ?");
      bindings.push(params.filters.financialYearId);
    }

    if (params.filters.ownerDocumentType) {
      where.push("owner_document_type = ?");
      bindings.push(params.filters.ownerDocumentType);
    }

    if (params.filters.ownerDocumentId) {
      where.push("owner_document_id = ?");
      bindings.push(params.filters.ownerDocumentId);
    }

    if (params.filters.sourceDocumentType) {
      where.push("source_document_type = ?");
      bindings.push(params.filters.sourceDocumentType);
    }

    if (params.filters.sourceDocumentId) {
      where.push("source_document_id = ?");
      bindings.push(params.filters.sourceDocumentId);
    }

    if (params.filters.partyId) {
      where.push("party_id = ?");
      bindings.push(params.filters.partyId);
    }

    if (params.filters.accountId) {
      where.push("account_id = ?");
      bindings.push(params.filters.accountId);
    }

    if (params.filters.obligationType) {
      where.push("obligation_type = ?");
      bindings.push(params.filters.obligationType);
    }

    if (params.filters.status) {
      where.push("status = ?");
      bindings.push(params.filters.status);
    }

    const rows = await this.all<ObligationRow>(
      `
      SELECT *
      FROM obligations
      WHERE ${where.join(" AND ")}
      ORDER BY document_date DESC, created_at DESC
      `,
      bindings,
    );

    return rows.map((row) => this.mapRow(row));
  }

  async listOutstanding(params: {
    financeTenantId: string;
    organizationId: string;
    partyId?: string | null;
    accountId?: string | null;
  }): Promise<Obligation[]> {
    const where = [
      "finance_tenant_id = ?",
      "organization_id = ?",
      "status IN ('OPEN', 'PARTIALLY_SETTLED')",
      "outstanding_amount > 0",
    ];

    const bindings: Array<string | number | null> = [
      params.financeTenantId,
      params.organizationId,
    ];

    if (params.partyId) {
      where.push("party_id = ?");
      bindings.push(params.partyId);
    }

    if (params.accountId) {
      where.push("account_id = ?");
      bindings.push(params.accountId);
    }

    const rows = await this.all<ObligationRow>(
      `
      SELECT *
      FROM obligations
      WHERE ${where.join(" AND ")}
      ORDER BY due_date ASC, document_date ASC, created_at ASC
      `,
      bindings,
    );

    return rows.map((row) => this.mapRow(row));
  }
}