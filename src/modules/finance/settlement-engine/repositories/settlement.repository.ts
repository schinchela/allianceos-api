import {
  BaseFinanceRepository,
  type FinanceD1Database,
} from "../../shared/base/BaseFinanceRepository";
import { FinanceId } from "../../shared/ids/FinanceId";

import type {
  Settlement,
  SettlementEvent,
  SettlementListFilter,
  SettlementMatch,
} from "../entities";

type SettlementRow = {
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
  settlement_type: Settlement["settlementType"];
  matching_strategy: Settlement["matchingStrategy"];
  party_id: string | null;
  account_id: string | null;
  settlement_date: string;
  currency_code: string;
  exchange_rate: number;
  gross_amount: number;
  discount_amount: number;
  write_off_amount: number;
  tax_adjustment_amount: number;
  exchange_difference_amount: number;
  net_settlement_amount: number;
  remarks: string | null;
  status: Settlement["status"];
  metadata: string | null;
  created_at: string;
  created_by: string | null;
  updated_at: string | null;
  updated_by: string | null;
  reversed_at: string | null;
  reversed_by: string | null;
  cancelled_at: string | null;
  cancelled_by: string | null;
};

type SettlementMatchRow = {
  id: string;
  settlement_id: string;
  obligation_id: string;
  sequence_number: number;
  allocated_amount: number;
  discount_amount: number;
  write_off_amount: number;
  tax_adjustment_amount: number;
  exchange_difference_amount: number;
  net_amount: number;
  remarks: string | null;
  metadata: string | null;
  created_at: string;
  created_by: string | null;
};

export class SettlementRepository extends BaseFinanceRepository {
  constructor(db: FinanceD1Database) {
    super(db);
  }

  private mapSettlement(row: SettlementRow): Settlement {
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
      settlementType: row.settlement_type,
      matchingStrategy: row.matching_strategy,
      partyId: row.party_id,
      accountId: row.account_id,
      settlementDate: row.settlement_date,
      currencyCode: row.currency_code,
      exchangeRate: Number(row.exchange_rate),
      grossAmount: Number(row.gross_amount),
      discountAmount: Number(row.discount_amount),
      writeOffAmount: Number(row.write_off_amount),
      taxAdjustmentAmount: Number(row.tax_adjustment_amount),
      exchangeDifferenceAmount: Number(row.exchange_difference_amount),
      netSettlementAmount: Number(row.net_settlement_amount),
      remarks: row.remarks,
      status: row.status,
      metadata: row.metadata,
      createdAt: row.created_at,
      createdBy: row.created_by,
      updatedAt: row.updated_at,
      updatedBy: row.updated_by,
      reversedAt: row.reversed_at,
      reversedBy: row.reversed_by,
      cancelledAt: row.cancelled_at,
      cancelledBy: row.cancelled_by,
    };
  }

  private mapMatch(row: SettlementMatchRow): SettlementMatch {
    return {
      id: row.id,
      settlementId: row.settlement_id,
      obligationId: row.obligation_id,
      sequenceNumber: row.sequence_number,
      allocatedAmount: Number(row.allocated_amount),
      discountAmount: Number(row.discount_amount),
      writeOffAmount: Number(row.write_off_amount),
      taxAdjustmentAmount: Number(row.tax_adjustment_amount),
      exchangeDifferenceAmount: Number(row.exchange_difference_amount),
      netAmount: Number(row.net_amount),
      remarks: row.remarks,
      metadata: row.metadata,
      createdAt: row.created_at,
      createdBy: row.created_by,
    };
  }

  async createSettlement(settlement: Settlement): Promise<void> {
    await this.run(
      `
      INSERT INTO settlements (
        id, version, tenant_id, finance_tenant_id, organization_id,
        financial_year_id, owner_engine, owner_document_type, owner_document_id,
        source_engine, source_document_type, source_document_id,
        settlement_type, matching_strategy, party_id, account_id,
        settlement_date, currency_code, exchange_rate, gross_amount,
        discount_amount, write_off_amount, tax_adjustment_amount,
        exchange_difference_amount, net_settlement_amount, remarks, status,
        metadata, created_at, created_by, updated_at, updated_by,
        reversed_at, reversed_by, cancelled_at, cancelled_by
      )
      VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      )
      `,
      [
        settlement.id,
        settlement.version,
        settlement.tenantId,
        settlement.financeTenantId,
        settlement.organizationId,
        settlement.financialYearId,
        settlement.ownerEngine,
        settlement.ownerDocumentType,
        settlement.ownerDocumentId,
        settlement.sourceEngine,
        settlement.sourceDocumentType,
        settlement.sourceDocumentId,
        settlement.settlementType,
        settlement.matchingStrategy,
        settlement.partyId,
        settlement.accountId,
        settlement.settlementDate,
        settlement.currencyCode,
        settlement.exchangeRate,
        settlement.grossAmount,
        settlement.discountAmount,
        settlement.writeOffAmount,
        settlement.taxAdjustmentAmount,
        settlement.exchangeDifferenceAmount,
        settlement.netSettlementAmount,
        settlement.remarks,
        settlement.status,
        settlement.metadata,
        settlement.createdAt,
        settlement.createdBy,
        settlement.updatedAt,
        settlement.updatedBy,
        settlement.reversedAt,
        settlement.reversedBy,
        settlement.cancelledAt,
        settlement.cancelledBy,
      ],
    );
  }

  async createMatch(match: SettlementMatch): Promise<void> {
    await this.run(
      `
      INSERT INTO settlement_matches (
        id, settlement_id, obligation_id, sequence_number,
        allocated_amount, discount_amount, write_off_amount,
        tax_adjustment_amount, exchange_difference_amount, net_amount,
        remarks, metadata, created_at, created_by
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        match.id,
        match.settlementId,
        match.obligationId,
        match.sequenceNumber,
        match.allocatedAmount,
        match.discountAmount,
        match.writeOffAmount,
        match.taxAdjustmentAmount,
        match.exchangeDifferenceAmount,
        match.netAmount,
        match.remarks,
        match.metadata,
        match.createdAt,
        match.createdBy,
      ],
    );
  }

  async createEvent(event: SettlementEvent): Promise<void> {
    await this.run(
      `
      INSERT INTO settlement_events (
        id, settlement_id, event_type, event_payload, created_at, created_by
      )
      VALUES (?, ?, ?, ?, ?, ?)
      `,
      [
        event.id,
        event.settlementId,
        event.eventType,
        event.eventPayload,
        event.createdAt,
        event.createdBy,
      ],
    );
  }

  async getSettlement(params: {
    financeTenantId: string;
    organizationId: string;
    settlementId: string;
  }): Promise<Settlement | null> {
    const row = await this.first<SettlementRow>(
      `
      SELECT *
      FROM settlements
      WHERE finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      LIMIT 1
      `,
      [params.financeTenantId, params.organizationId, params.settlementId],
    );

    return row ? this.mapSettlement(row) : null;
  }

  async getSettlementOrThrow(params: {
    financeTenantId: string;
    organizationId: string;
    settlementId: string;
  }): Promise<Settlement> {
    const settlement = await this.getSettlement(params);

    if (!settlement) {
      throw new Error("Settlement not found.");
    }

    return settlement;
  }

  async listSettlementMatches(params: {
    settlementId: string;
  }): Promise<SettlementMatch[]> {
    const rows = await this.all<SettlementMatchRow>(
      `
      SELECT *
      FROM settlement_matches
      WHERE settlement_id = ?
      ORDER BY sequence_number ASC
      `,
      [params.settlementId],
    );

    return rows.map((row) => this.mapMatch(row));
  }

  async getSettlementMatches(params: {
    settlementId: string;
  }): Promise<SettlementMatch[]> {
    return this.listSettlementMatches(params);
  }

  async listMatchesByObligation(params: {
    obligationId: string;
  }): Promise<SettlementMatch[]> {
    const rows = await this.all<SettlementMatchRow>(
      `
      SELECT *
      FROM settlement_matches
      WHERE obligation_id = ?
      ORDER BY created_at ASC
      `,
      [params.obligationId],
    );

    return rows.map((row) => this.mapMatch(row));
  }

  async listSettlements(params: {
    financeTenantId: string;
    organizationId: string;
    filters?: Partial<SettlementListFilter>;
  }): Promise<Settlement[]> {
    const where = ["finance_tenant_id = ?", "organization_id = ?"];
    const bindings: Array<string | number | null> = [
      params.financeTenantId,
      params.organizationId,
    ];

    if (params.filters?.financialYearId) {
      where.push("financial_year_id = ?");
      bindings.push(params.filters.financialYearId);
    }

    if (params.filters?.sourceDocumentType) {
      where.push("source_document_type = ?");
      bindings.push(params.filters.sourceDocumentType);
    }

    if (params.filters?.sourceDocumentId) {
      where.push("source_document_id = ?");
      bindings.push(params.filters.sourceDocumentId);
    }

    if (params.filters?.ownerDocumentType) {
      where.push("owner_document_type = ?");
      bindings.push(params.filters.ownerDocumentType);
    }

    if (params.filters?.ownerDocumentId) {
      where.push("owner_document_id = ?");
      bindings.push(params.filters.ownerDocumentId);
    }

    if (params.filters?.partyId) {
      where.push("party_id = ?");
      bindings.push(params.filters.partyId);
    }

    if (params.filters?.accountId) {
      where.push("account_id = ?");
      bindings.push(params.filters.accountId);
    }

    if (params.filters?.status) {
      where.push("status = ?");
      bindings.push(params.filters.status);
    }

    if (params.filters?.fromDate) {
      where.push("settlement_date >= ?");
      bindings.push(params.filters.fromDate);
    }

    if (params.filters?.toDate) {
      where.push("settlement_date <= ?");
      bindings.push(params.filters.toDate);
    }

    const rows = await this.all<SettlementRow>(
      `
      SELECT *
      FROM settlements
      WHERE ${where.join(" AND ")}
      ORDER BY settlement_date DESC, created_at DESC
      `,
      bindings,
    );

    return rows.map((row) => this.mapSettlement(row));
  }

  async markReversed(params: {
    financeTenantId: string;
    organizationId: string;
    settlementId: string;
    userId: string | null;
    now: string;
  }): Promise<void> {
    await this.run(
      `
      UPDATE settlements
      SET
        status = 'REVERSED',
        version = version + 1,
        reversed_at = ?,
        reversed_by = ?,
        updated_at = ?,
        updated_by = ?
      WHERE finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
        AND status = 'ACTIVE'
      `,
      [
        params.now,
        params.userId,
        params.now,
        params.userId,
        params.financeTenantId,
        params.organizationId,
        params.settlementId,
      ],
    );
  }

  async markCancelled(params: {
    financeTenantId: string;
    organizationId: string;
    settlementId: string;
    userId: string | null;
    now: string;
  }): Promise<void> {
    await this.run(
      `
      UPDATE settlements
      SET
        status = 'CANCELLED',
        version = version + 1,
        cancelled_at = ?,
        cancelled_by = ?,
        updated_at = ?,
        updated_by = ?
      WHERE finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
        AND status = 'ACTIVE'
      `,
      [
        params.now,
        params.userId,
        params.now,
        params.userId,
        params.financeTenantId,
        params.organizationId,
        params.settlementId,
      ],
    );
  }

  async reverseSettlement(params: {
    financeTenantId: string;
    organizationId: string;
    settlementId: string;
    userId: string | null;
    now: string;
    reason: string;
  }): Promise<void> {
    const settlement = await this.getSettlementOrThrow({
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      settlementId: params.settlementId,
    });

    if (settlement.status !== "ACTIVE") {
      throw new Error("Only active settlements can be reversed.");
    }

    await this.markReversed(params);

    await this.createEvent({
      id: FinanceId.create("sev"),
      settlementId: params.settlementId,
      eventType: "SettlementReversed",
      eventPayload: JSON.stringify({ reason: params.reason }),
      createdAt: params.now,
      createdBy: params.userId,
    });
  }

  async cancelSettlement(params: {
    financeTenantId: string;
    organizationId: string;
    settlementId: string;
    userId: string | null;
    now: string;
    reason: string;
  }): Promise<void> {
    const settlement = await this.getSettlementOrThrow({
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      settlementId: params.settlementId,
    });

    if (settlement.status !== "ACTIVE") {
      throw new Error("Only active settlements can be cancelled.");
    }

    await this.markCancelled(params);

    await this.createEvent({
      id: FinanceId.create("sev"),
      settlementId: params.settlementId,
      eventType: "SettlementCancelled",
      eventPayload: JSON.stringify({ reason: params.reason }),
      createdAt: params.now,
      createdBy: params.userId,
    });
  }

  async suggestOpenObligations(params: {
    financeTenantId: string;
    organizationId: string;
    partyId?: string | null;
    accountId?: string | null;
    obligationType?: string | null;
    limit?: number;
  }): Promise<any[]> {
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

    if (params.obligationType) {
      where.push("obligation_type = ?");
      bindings.push(params.obligationType);
    }

    bindings.push(params.limit ?? 50);

    return this.all<any>(
      `
      SELECT
        id,
        source_document_type,
        source_document_id,
        obligation_type,
        party_id,
        account_id,
        document_date,
        due_date,
        original_amount,
        settled_amount,
        outstanding_amount,
        status
      FROM obligations
      WHERE ${where.join(" AND ")}
      ORDER BY due_date ASC, document_date ASC, created_at ASC
      LIMIT ?
      `,
      bindings,
    );
  }

  async outstandingRegister(params: {
    financeTenantId: string;
    organizationId: string;
    partyId?: string | null;
    accountId?: string | null;
    status?: string | null;
  }): Promise<any[]> {
    const where = ["finance_tenant_id = ?", "organization_id = ?"];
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

    if (params.status) {
      where.push("status = ?");
      bindings.push(params.status);
    }

    return this.all<any>(
      `
      SELECT
        id,
        source_document_type,
        source_document_id,
        obligation_type,
        party_id,
        account_id,
        document_date,
        due_date,
        original_amount,
        settled_amount,
        outstanding_amount,
        status
      FROM obligations
      WHERE ${where.join(" AND ")}
      ORDER BY document_date DESC, created_at DESC
      `,
      bindings,
    );
  }

  async settlementRegister(params: {
    financeTenantId: string;
    organizationId: string;
    fromDate?: string | null;
    toDate?: string | null;
    status?: string | null;
  }): Promise<any[]> {
    const where = ["finance_tenant_id = ?", "organization_id = ?"];
    const bindings: Array<string | number | null> = [
      params.financeTenantId,
      params.organizationId,
    ];

    if (params.fromDate) {
      where.push("settlement_date >= ?");
      bindings.push(params.fromDate);
    }

    if (params.toDate) {
      where.push("settlement_date <= ?");
      bindings.push(params.toDate);
    }

    if (params.status) {
      where.push("status = ?");
      bindings.push(params.status);
    }

    return this.all<any>(
      `
      SELECT
        id,
        source_document_type,
        source_document_id,
        settlement_type,
        matching_strategy,
        party_id,
        account_id,
        settlement_date,
        gross_amount,
        discount_amount,
        write_off_amount,
        tax_adjustment_amount,
        exchange_difference_amount,
        net_settlement_amount,
        status
      FROM settlements
      WHERE ${where.join(" AND ")}
      ORDER BY settlement_date DESC, created_at DESC
      `,
      bindings,
    );
  }

  async allocationHistory(params: {
    financeTenantId: string;
    organizationId: string;
    obligationId?: string | null;
    settlementId?: string | null;
  }): Promise<any[]> {
    const where = ["s.finance_tenant_id = ?", "s.organization_id = ?"];
    const bindings: Array<string | number | null> = [
      params.financeTenantId,
      params.organizationId,
    ];

    if (params.obligationId) {
      where.push("m.obligation_id = ?");
      bindings.push(params.obligationId);
    }

    if (params.settlementId) {
      where.push("m.settlement_id = ?");
      bindings.push(params.settlementId);
    }

    return this.all<any>(
      `
      SELECT
        m.id,
        m.settlement_id,
        m.obligation_id,
        s.settlement_type,
        s.source_document_type,
        s.source_document_id,
        s.settlement_date,
        m.allocated_amount,
        m.discount_amount,
        m.write_off_amount,
        m.tax_adjustment_amount,
        m.exchange_difference_amount,
        m.net_amount,
        s.status
      FROM settlement_matches m
      INNER JOIN settlements s ON s.id = m.settlement_id
      WHERE ${where.join(" AND ")}
      ORDER BY s.settlement_date DESC, m.sequence_number ASC
      `,
      bindings,
    );
  }

  async agingReport(params: {
    financeTenantId: string;
    organizationId: string;
    asOfDate: string;
    partyId?: string | null;
  }): Promise<any[]> {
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

    bindings.push(params.asOfDate);
    bindings.push(params.asOfDate);
    bindings.push(params.asOfDate);
    bindings.push(params.asOfDate);

    return this.all<any>(
      `
      SELECT
        party_id,
        account_id,
        SUM(CASE WHEN julianday(?) - julianday(COALESCE(due_date, document_date)) <= 0 THEN outstanding_amount ELSE 0 END) AS current_amount,
        SUM(CASE WHEN julianday(?) - julianday(COALESCE(due_date, document_date)) BETWEEN 1 AND 30 THEN outstanding_amount ELSE 0 END) AS bucket_1_30,
        SUM(CASE WHEN julianday(?) - julianday(COALESCE(due_date, document_date)) BETWEEN 31 AND 60 THEN outstanding_amount ELSE 0 END) AS bucket_31_60,
        SUM(CASE WHEN julianday(?) - julianday(COALESCE(due_date, document_date)) > 60 THEN outstanding_amount ELSE 0 END) AS bucket_60_plus,
        SUM(outstanding_amount) AS total_outstanding
      FROM obligations
      WHERE ${where.join(" AND ")}
      GROUP BY party_id, account_id
      ORDER BY total_outstanding DESC
      `,
      bindings,
    );
  }
}