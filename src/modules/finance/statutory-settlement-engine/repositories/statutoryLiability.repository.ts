import type {
  CreateStatutoryLiabilityInput,
  StatutoryLiability,
  StatutorySettlementLiabilityStatus,
} from "../entities";

type FinanceDatabase = D1Database;
type Binding = string | number | null;

interface LiabilityRow {
  id: string;
  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;
  financial_year_id: string;
  country_code: string;
  regime: string;
  adapter_code: string;
  jurisdiction_code: string | null;
  liability_code: string;
  liability_name: string;
  period_from: string;
  period_to: string;
  due_date: string;
  status: StatutorySettlementLiabilityStatus;
  total_taxable_amount: number;
  total_tax_amount: number;
  total_interest_amount: number;
  total_penalty_amount: number;
  total_fee_amount: number;
  total_amount: number;
  allocated_amount: number;
  outstanding_amount: number;
  currency_code: string;
  metadata_json: string | null;
  source_engine: string | null;
  source_type: string | null;
  source_id: string | null;
  source_version: string | null;
  created_at: string;
  created_by: string | null;
  updated_at: string;
  updated_by: string | null;
}

function mapRow(row: LiabilityRow): StatutoryLiability {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    financeTenantId: row.finance_tenant_id,
    organizationId: row.organization_id,
    financialYearId: row.financial_year_id,
    countryCode: row.country_code,
    regime: row.regime,
    adapterCode: row.adapter_code,
    jurisdictionCode: row.jurisdiction_code,
    liabilityCode: row.liability_code,
    liabilityName: row.liability_name,
    periodFrom: row.period_from,
    periodTo: row.period_to,
    dueDate: row.due_date,
    status: row.status,
    totalTaxableAmount: Number(row.total_taxable_amount || 0),
    totalTaxAmount: Number(row.total_tax_amount || 0),
    totalInterestAmount: Number(row.total_interest_amount || 0),
    totalPenaltyAmount: Number(row.total_penalty_amount || 0),
    totalFeeAmount: Number(row.total_fee_amount || 0),
    totalAmount: Number(row.total_amount || 0),
    allocatedAmount: Number(row.allocated_amount || 0),
    outstandingAmount: Number(row.outstanding_amount || 0),
    currencyCode: row.currency_code,
    metadata: row.metadata_json
      ? JSON.parse(row.metadata_json)
      : undefined,
    sourceEngine: row.source_engine,
    sourceType: row.source_type,
    sourceId: row.source_id,
    sourceVersion: row.source_version,
    createdAt: row.created_at,
    createdBy: row.created_by,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
  };
}

export class StatutoryLiabilityRepository {
  constructor(
    private readonly db: FinanceDatabase,
  ) {}

  async create(params: {
    input: CreateStatutoryLiabilityInput;
    userId: string | null;
    sourceEngine?: string | null;
    sourceType?: string | null;
    sourceId?: string | null;
  }): Promise<StatutoryLiability> {
    const now = new Date().toISOString();
    const id =
      `fsl_${crypto.randomUUID().replace(/-/g, "")}`;

    const interest =
      Number(params.input.totalInterestAmount || 0);
    const penalty =
      Number(params.input.totalPenaltyAmount || 0);
    const fee =
      Number(params.input.totalFeeAmount || 0);
    const tax =
      Number(params.input.totalTaxAmount || 0);
    const total =
      tax + interest + penalty + fee;

    await this.db
      .prepare(
        `
        INSERT INTO finance_statutory_liabilities (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          financial_year_id,
          country_code,
          regime,
          adapter_code,
          jurisdiction_code,
          liability_code,
          liability_name,
          period_from,
          period_to,
          due_date,
          status,
          total_taxable_amount,
          total_tax_amount,
          total_interest_amount,
          total_penalty_amount,
          total_fee_amount,
          total_amount,
          allocated_amount,
          outstanding_amount,
          currency_code,
          metadata_json,
          source_engine,
          source_type,
          source_id,
          source_version,
          created_at,
          created_by,
          updated_at,
          updated_by
        )
        VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, 'OPEN', ?, ?, ?, ?, ?, ?,
          0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        )
        `,
      )
      .bind(
        id,
        params.input.tenantId,
        params.input.financeTenantId,
        params.input.organizationId,
        params.input.financialYearId,
        params.input.countryCode,
        params.input.regime,
        params.input.adapterCode,
        params.input.jurisdictionCode || null,
        params.input.liabilityCode,
        params.input.liabilityName,
        params.input.periodFrom,
        params.input.periodTo,
        params.input.dueDate,
        Number(params.input.totalTaxableAmount || 0),
        tax,
        interest,
        penalty,
        fee,
        total,
        total,
        params.input.currencyCode,
        params.input.metadata
          ? JSON.stringify(params.input.metadata)
          : null,
        params.sourceEngine || null,
        params.sourceType || null,
        params.sourceId || null,
        params.input.sourceVersion || null,
        now,
        params.userId,
        now,
        params.userId,
      )
      .run();

    const created = await this.getById({
      tenantId: params.input.tenantId,
      financeTenantId: params.input.financeTenantId,
      organizationId: params.input.organizationId,
      id,
    });

    if (!created) {
      throw new Error(
        "Statutory liability was created but could not be reloaded.",
      );
    }

    return created;
  }

  async publish(params: {
    input: CreateStatutoryLiabilityInput;
    userId: string | null;
  }): Promise<{
    liability: StatutoryLiability;
    created: boolean;
  }> {
    if (!params.input.sourceId) {
      throw new Error(
        "sourceId is required for provider publication.",
      );
    }

    const existing = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_statutory_liabilities
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND adapter_code = ?
          AND liability_code = ?
          AND period_from = ?
          AND period_to = ?
          AND source_id = ?
        LIMIT 1
        `,
      )
      .bind(
        params.input.tenantId,
        params.input.financeTenantId,
        params.input.organizationId,
        params.input.adapterCode,
        params.input.liabilityCode,
        params.input.periodFrom,
        params.input.periodTo,
        params.input.sourceId,
      )
      .first<LiabilityRow>();

    if (!existing) {
      const liability = await this.create({
        input: params.input,
        userId: params.userId,
        sourceEngine:
          params.input.sourceEngine || null,
        sourceType:
          params.input.sourceType || null,
        sourceId:
          params.input.sourceId,
      });

      await this.addPublicationEvent({
        tenantId: params.input.tenantId,
        financeTenantId:
          params.input.financeTenantId,
        organizationId:
          params.input.organizationId,
        liabilityId: liability.id,
        eventType: "PUBLISHED",
        sourceEngine:
          params.input.sourceEngine || null,
        sourceType:
          params.input.sourceType || null,
        sourceId:
          params.input.sourceId,
        sourceVersion:
          params.input.sourceVersion || null,
        previousAmount: null,
        currentAmount:
          liability.totalAmount,
        previousDueDate: null,
        currentDueDate:
          liability.dueDate,
        payload: params.input,
        userId: params.userId,
      });

      return {
        liability,
        created: true,
      };
    }

    const interest =
      Number(
        params.input.totalInterestAmount || 0,
      );
    const penalty =
      Number(
        params.input.totalPenaltyAmount || 0,
      );
    const fee =
      Number(
        params.input.totalFeeAmount || 0,
      );
    const tax =
      Number(
        params.input.totalTaxAmount || 0,
      );
    const total =
      tax + interest + penalty + fee;

    const changed =
      Number(existing.total_amount || 0) !==
        total ||
      existing.due_date !==
        params.input.dueDate ||
      existing.liability_name !==
        params.input.liabilityName ||
      Number(
        existing.total_taxable_amount || 0,
      ) !==
        Number(
          params.input.totalTaxableAmount ||
            0,
        );

    const now =
      new Date().toISOString();

    await this.db
      .prepare(
        `
        UPDATE finance_statutory_liabilities
        SET financial_year_id = ?,
            country_code = ?,
            regime = ?,
            jurisdiction_code = ?,
            liability_name = ?,
            due_date = ?,
            total_taxable_amount = ?,
            total_tax_amount = ?,
            total_interest_amount = ?,
            total_penalty_amount = ?,
            total_fee_amount = ?,
            total_amount = ?,
            outstanding_amount = CASE
              WHEN status IN ('OPEN', 'PARTIALLY_ALLOCATED')
              THEN MAX(?, 0)
              ELSE outstanding_amount
            END,
            currency_code = ?,
            metadata_json = ?,
            source_engine = ?,
            source_type = ?,
            source_version = ?,
            updated_at = ?,
            updated_by = ?
        WHERE id = ?
        `,
      )
      .bind(
        params.input.financialYearId,
        params.input.countryCode,
        params.input.regime,
        params.input.jurisdictionCode || null,
        params.input.liabilityName,
        params.input.dueDate,
        Number(
          params.input.totalTaxableAmount || 0,
        ),
        tax,
        interest,
        penalty,
        fee,
        total,
        total -
          Number(
            existing.allocated_amount || 0,
          ),
        params.input.currencyCode,
        params.input.metadata
          ? JSON.stringify(
              params.input.metadata,
            )
          : null,
        params.input.sourceEngine || null,
        params.input.sourceType || null,
        params.input.sourceVersion || null,
        now,
        params.userId,
        existing.id,
      )
      .run();

    const liability =
      await this.getById({
        tenantId:
          params.input.tenantId,
        financeTenantId:
          params.input.financeTenantId,
        organizationId:
          params.input.organizationId,
        id: existing.id,
      });

    if (!liability) {
      throw new Error(
        "Published statutory liability could not be reloaded.",
      );
    }

    await this.addPublicationEvent({
      tenantId: params.input.tenantId,
      financeTenantId:
        params.input.financeTenantId,
      organizationId:
        params.input.organizationId,
      liabilityId: existing.id,
      eventType:
        changed
          ? "UPDATED"
          : "REPUBLISHED",
      sourceEngine:
        params.input.sourceEngine || null,
      sourceType:
        params.input.sourceType || null,
      sourceId:
        params.input.sourceId,
      sourceVersion:
        params.input.sourceVersion || null,
      previousAmount:
        Number(
          existing.total_amount || 0,
        ),
      currentAmount:
        liability.totalAmount,
      previousDueDate:
        existing.due_date,
      currentDueDate:
        liability.dueDate,
      payload: params.input,
      userId: params.userId,
    });

    return {
      liability,
      created: false,
    };
  }

  async publicationEvents(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    liabilityId: string;
  }) {
    const result = await this.db
      .prepare(
        `
        SELECT
          e.id,
          e.event_type,
          e.source_engine,
          e.source_type,
          e.source_id,
          e.source_version,
          e.previous_amount,
          e.current_amount,
          e.previous_due_date,
          e.current_due_date,
          e.payload_json,
          e.created_at,
          COALESCE(u.name, e.created_by) AS created_by_name
        FROM finance_statutory_liability_events e
        LEFT JOIN users u
          ON u.id = e.created_by
        WHERE e.tenant_id = ?
          AND e.finance_tenant_id = ?
          AND e.organization_id = ?
          AND e.statutory_liability_id = ?
        ORDER BY e.created_at ASC
        `,
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.liabilityId,
      )
      .all<Record<string, unknown>>();

    return (result.results || []).map(
      (row) => ({
        id: String(row.id),
        eventType:
          String(row.event_type),
        sourceEngine:
          row.source_engine
            ? String(row.source_engine)
            : null,
        sourceType:
          row.source_type
            ? String(row.source_type)
            : null,
        sourceId:
          row.source_id
            ? String(row.source_id)
            : null,
        sourceVersion:
          row.source_version
            ? String(
                row.source_version,
              )
            : null,
        previousAmount:
          row.previous_amount === null ||
          row.previous_amount === undefined
            ? null
            : Number(
                row.previous_amount,
              ),
        currentAmount:
          row.current_amount === null ||
          row.current_amount === undefined
            ? null
            : Number(
                row.current_amount,
              ),
        previousDueDate:
          row.previous_due_date
            ? String(
                row.previous_due_date,
              )
            : null,
        currentDueDate:
          row.current_due_date
            ? String(
                row.current_due_date,
              )
            : null,
        payload:
          row.payload_json
            ? JSON.parse(
                String(
                  row.payload_json,
                ),
              )
            : null,
        createdAt:
          String(row.created_at),
        createdBy:
          row.created_by_name
            ? String(
                row.created_by_name,
              )
            : null,
      }),
    );
  }

  private async addPublicationEvent(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    liabilityId: string;
    eventType:
      | "PUBLISHED"
      | "REPUBLISHED"
      | "UPDATED"
      | "CANCELLED"
      | "REVERSED";
    sourceEngine?: string | null;
    sourceType?: string | null;
    sourceId?: string | null;
    sourceVersion?: string | null;
    previousAmount?: number | null;
    currentAmount?: number | null;
    previousDueDate?: string | null;
    currentDueDate?: string | null;
    payload?: unknown;
    userId: string | null;
  }) {
    await this.db
      .prepare(
        `
        INSERT INTO finance_statutory_liability_events (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          statutory_liability_id,
          event_type,
          source_engine,
          source_type,
          source_id,
          source_version,
          previous_amount,
          current_amount,
          previous_due_date,
          current_due_date,
          payload_json,
          created_at,
          created_by
        )
        VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        )
        `,
      )
      .bind(
        `fsle_${crypto.randomUUID().replace(/-/g, "")}`,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.liabilityId,
        params.eventType,
        params.sourceEngine || null,
        params.sourceType || null,
        params.sourceId || null,
        params.sourceVersion || null,
        params.previousAmount ?? null,
        params.currentAmount ?? null,
        params.previousDueDate || null,
        params.currentDueDate || null,
        params.payload === undefined
          ? null
          : JSON.stringify(params.payload),
        new Date().toISOString(),
        params.userId,
      )
      .run();
  }

  async getById(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
  }): Promise<StatutoryLiability | null> {
    const row = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_statutory_liabilities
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
        params.id,
      )
      .first<LiabilityRow>();

    return row ? mapRow(row) : null;
  }

  async list(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId?: string | null;
    status?: string | null;
    regime?: string | null;
  }): Promise<StatutoryLiability[]> {
    const clauses = [
      "tenant_id = ?",
      "finance_tenant_id = ?",
      "organization_id = ?",
    ];

    const bindings: Binding[] = [
      params.tenantId,
      params.financeTenantId,
      params.organizationId,
    ];

    if (params.financialYearId) {
      clauses.push("financial_year_id = ?");
      bindings.push(params.financialYearId);
    }

    if (params.status) {
      clauses.push("status = ?");
      bindings.push(params.status);
    }

    if (params.regime) {
      clauses.push("regime = ?");
      bindings.push(params.regime);
    }

    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_statutory_liabilities
        WHERE ${clauses.join(" AND ")}
        ORDER BY
          CASE
            WHEN status IN ('OPEN', 'PARTIALLY_ALLOCATED')
             AND due_date < date('now')
            THEN 0
            ELSE 1
          END,
          due_date ASC,
          created_at DESC
        `,
      )
      .bind(...bindings)
      .all<LiabilityRow>();

    return (result.results || []).map(mapRow);
  }

  async summary(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId?: string | null;
  }) {
    const bindings: Binding[] = [
      params.tenantId,
      params.financeTenantId,
      params.organizationId,
    ];

    const yearClause = params.financialYearId
      ? "AND financial_year_id = ?"
      : "";

    if (params.financialYearId) {
      bindings.push(params.financialYearId);
    }

    const totals = await this.db
      .prepare(
        `
        SELECT
          COUNT(*) AS total_liabilities,
          SUM(
            CASE
              WHEN status IN ('OPEN', 'PARTIALLY_ALLOCATED')
              THEN 1 ELSE 0
            END
          ) AS open_liabilities,
          SUM(
            CASE
              WHEN status IN ('OPEN', 'PARTIALLY_ALLOCATED')
               AND due_date < date('now')
              THEN 1 ELSE 0
            END
          ) AS overdue_liabilities,
          COALESCE(SUM(total_amount), 0) AS total_amount,
          COALESCE(
            SUM(
              CASE
                WHEN status IN ('OPEN', 'PARTIALLY_ALLOCATED')
                THEN outstanding_amount
                ELSE 0
              END
            ),
            0
          ) AS outstanding_amount,
          MIN(
            CASE
              WHEN status IN ('OPEN', 'PARTIALLY_ALLOCATED')
              THEN due_date
              ELSE NULL
            END
          ) AS next_due_date
        FROM finance_statutory_liabilities
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          ${yearClause}
        `,
      )
      .bind(...bindings)
      .first<Record<string, number | string | null>>();

    const byRegime = await this.db
      .prepare(
        `
        SELECT
          country_code,
          regime,
          adapter_code,
          COUNT(*) AS liability_count,
          COALESCE(SUM(outstanding_amount), 0) AS outstanding_amount,
          MIN(due_date) AS next_due_date
        FROM finance_statutory_liabilities
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          ${yearClause}
        GROUP BY
          country_code,
          regime,
          adapter_code
        ORDER BY outstanding_amount DESC, regime ASC
        `,
      )
      .bind(...bindings)
      .all<Record<string, unknown>>();

    return {
      totals: {
        totalLiabilities:
          Number(totals?.total_liabilities || 0),
        openLiabilities:
          Number(totals?.open_liabilities || 0),
        overdueLiabilities:
          Number(totals?.overdue_liabilities || 0),
        totalAmount:
          Number(totals?.total_amount || 0),
        outstandingAmount:
          Number(totals?.outstanding_amount || 0),
        nextDueDate:
          totals?.next_due_date || null,
      },
      byRegime: byRegime.results || [],
    };
  }
}
