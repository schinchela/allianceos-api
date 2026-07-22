type FinanceDatabase = D1Database;
type Binding = string | number | null;
type Row = Record<string, unknown>;

export interface CreateStatutoryExceptionInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  statutoryLiabilityId?: string | null;
  settlementInstructionId?: string | null;
  exceptionCode: string;
  title: string;
  description?: string | null;
  exceptionType: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  dueDate?: string | null;
  ownerUserId?: string | null;
  source?: "SYSTEM" | "MANUAL" | "PROVIDER";
  metadata?: Record<string, unknown>;
  userId: string | null;
}

export class StatutoryComplianceRepository {
  constructor(
    private readonly db: FinanceDatabase,
  ) {}

  async calendar(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId?: string | null;
    fromDate?: string | null;
    toDate?: string | null;
  }) {
    const clauses = [
      "tenant_id = ?",
      "finance_tenant_id = ?",
      "organization_id = ?",
      "status NOT IN ('CANCELLED', 'REVERSED')",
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

    if (params.fromDate) {
      clauses.push("due_date >= ?");
      bindings.push(params.fromDate);
    }

    if (params.toDate) {
      clauses.push("due_date <= ?");
      bindings.push(params.toDate);
    }

    const result = await this.db
      .prepare(
        `
        SELECT
          id,
          financial_year_id,
          country_code,
          regime,
          adapter_code,
          liability_code,
          liability_name,
          period_from,
          period_to,
          due_date,
          status,
          outstanding_amount,
          currency_code,
          CASE
            WHEN status IN ('PAID', 'ALLOCATED') THEN 'COMPLETED'
            WHEN due_date < date('now') THEN 'OVERDUE'
            WHEN due_date = date('now') THEN 'DUE_TODAY'
            WHEN due_date <= date('now', '+7 day') THEN 'DUE_SOON'
            ELSE 'UPCOMING'
          END AS calendar_status,
          CAST(
            julianday(due_date) - julianday(date('now'))
            AS INTEGER
          ) AS days_to_due
        FROM finance_statutory_liabilities
        WHERE ${clauses.join(" AND ")}
        ORDER BY due_date ASC, regime ASC, liability_name ASC
        `,
      )
      .bind(...bindings)
      .all<Row>();

    const entries = (result.results || []).map(
      (row) => ({
        id: String(row.id),
        financialYearId:
          String(row.financial_year_id),
        countryCode:
          String(row.country_code),
        regime: String(row.regime),
        adapterCode:
          String(row.adapter_code),
        liabilityCode:
          String(row.liability_code),
        liabilityName:
          String(row.liability_name),
        periodFrom:
          String(row.period_from),
        periodTo:
          String(row.period_to),
        dueDate: String(row.due_date),
        status: String(row.status),
        calendarStatus:
          String(row.calendar_status),
        daysToDue:
          Number(row.days_to_due || 0),
        outstandingAmount:
          Number(row.outstanding_amount || 0),
        currencyCode:
          String(row.currency_code),
      }),
    );

    return {
      entries,
      summary: {
        overdue: entries.filter(
          (entry) =>
            entry.calendarStatus ===
            "OVERDUE",
        ).length,
        dueToday: entries.filter(
          (entry) =>
            entry.calendarStatus ===
            "DUE_TODAY",
        ).length,
        dueSoon: entries.filter(
          (entry) =>
            entry.calendarStatus ===
            "DUE_SOON",
        ).length,
        upcoming: entries.filter(
          (entry) =>
            entry.calendarStatus ===
            "UPCOMING",
        ).length,
        completed: entries.filter(
          (entry) =>
            entry.calendarStatus ===
            "COMPLETED",
        ).length,
      },
    };
  }

  async synchronizeOverdueExceptions(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId?: string | null;
    userId: string | null;
  }) {
    const clauses = [
      "tenant_id = ?",
      "finance_tenant_id = ?",
      "organization_id = ?",
      "status IN ('OPEN', 'PARTIALLY_ALLOCATED')",
      "outstanding_amount > 0",
      "due_date < date('now')",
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

    const liabilities = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_statutory_liabilities
        WHERE ${clauses.join(" AND ")}
        `,
      )
      .bind(...bindings)
      .all<Row>();

    let createdCount = 0;

    for (const liability of liabilities.results || []) {
      const existing = await this.db
        .prepare(
          `
          SELECT id
          FROM finance_statutory_exceptions
          WHERE tenant_id = ?
            AND finance_tenant_id = ?
            AND organization_id = ?
            AND exception_code = 'OVERDUE_LIABILITY'
            AND statutory_liability_id = ?
            AND source = 'SYSTEM'
            AND status IN ('OPEN', 'IN_REVIEW')
          LIMIT 1
          `,
        )
        .bind(
          params.tenantId,
          params.financeTenantId,
          params.organizationId,
          String(liability.id),
        )
        .first<{ id: string }>();

      if (existing) {
        continue;
      }

      const daysOverdue = Math.max(
        1,
        Math.floor(
          (
            Date.now() -
            new Date(
              String(liability.due_date),
            ).getTime()
          ) /
            86_400_000,
        ),
      );

      const severity =
        daysOverdue > 30
          ? "CRITICAL"
          : daysOverdue > 14
            ? "HIGH"
            : "MEDIUM";

      await this.createException({
        tenantId: params.tenantId,
        financeTenantId:
          params.financeTenantId,
        organizationId:
          params.organizationId,
        financialYearId:
          String(
            liability.financial_year_id,
          ),
        statutoryLiabilityId:
          String(liability.id),
        exceptionCode:
          "OVERDUE_LIABILITY",
        title:
          `${String(
            liability.liability_name,
          )} is overdue`,
        description:
          `The statutory liability was due on ${String(
            liability.due_date,
          )} and remains outstanding.`,
        exceptionType:
          "COMPLIANCE_OVERDUE",
        severity,
        dueDate:
          String(liability.due_date),
        source: "SYSTEM",
        metadata: {
          liabilityCode:
            liability.liability_code,
          adapterCode:
            liability.adapter_code,
          outstandingAmount:
            Number(
              liability.outstanding_amount ||
                0,
            ),
          daysOverdue,
        },
        userId: params.userId,
      });

      createdCount += 1;
    }

    return {
      createdCount,
      scannedCount:
        liabilities.results?.length || 0,
    };
  }

  async createException(
    input: CreateStatutoryExceptionInput,
  ) {
    const now = new Date().toISOString();
    const id =
      `fse_${crypto.randomUUID().replace(/-/g, "")}`;

    await this.db
      .prepare(
        `
        INSERT INTO finance_statutory_exceptions (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          financial_year_id,
          statutory_liability_id,
          settlement_instruction_id,
          exception_code,
          title,
          description,
          exception_type,
          severity,
          status,
          due_date,
          owner_user_id,
          source,
          metadata_json,
          created_at,
          created_by,
          updated_at,
          updated_by
        )
        VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'OPEN',
          ?, ?, ?, ?, ?, ?, ?, ?, ?
        )
        `,
      )
      .bind(
        id,
        input.tenantId,
        input.financeTenantId,
        input.organizationId,
        input.financialYearId,
        input.statutoryLiabilityId || null,
        input.settlementInstructionId || null,
        input.exceptionCode,
        input.title,
        input.description || null,
        input.exceptionType,
        input.severity,
        input.dueDate || null,
        input.ownerUserId || null,
        input.source || "MANUAL",
        input.metadata
          ? JSON.stringify(input.metadata)
          : null,
        now,
        input.userId,
        now,
        input.userId,
      )
      .run();

    return this.getException({
      tenantId: input.tenantId,
      financeTenantId:
        input.financeTenantId,
      organizationId:
        input.organizationId,
      id,
    });
  }

  async listExceptions(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId?: string | null;
    status?: string | null;
    severity?: string | null;
  }) {
    const clauses = [
      "e.tenant_id = ?",
      "e.finance_tenant_id = ?",
      "e.organization_id = ?",
    ];

    const bindings: Binding[] = [
      params.tenantId,
      params.financeTenantId,
      params.organizationId,
    ];

    if (params.financialYearId) {
      clauses.push(
        "e.financial_year_id = ?",
      );
      bindings.push(
        params.financialYearId,
      );
    }

    if (params.status) {
      clauses.push("e.status = ?");
      bindings.push(params.status);
    }

    if (params.severity) {
      clauses.push("e.severity = ?");
      bindings.push(params.severity);
    }

    const result = await this.db
      .prepare(
        `
        SELECT
          e.*,
          l.liability_code,
          l.liability_name,
          s.instruction_number,
          COALESCE(owner.name, e.owner_user_id) AS owner_name,
          COALESCE(resolver.name, e.resolved_by) AS resolved_by_name
        FROM finance_statutory_exceptions e
        LEFT JOIN finance_statutory_liabilities l
          ON l.id = e.statutory_liability_id
        LEFT JOIN finance_statutory_settlement_instructions s
          ON s.id = e.settlement_instruction_id
        LEFT JOIN users owner
          ON owner.id = e.owner_user_id
        LEFT JOIN users resolver
          ON resolver.id = e.resolved_by
        WHERE ${clauses.join(" AND ")}
        ORDER BY
          CASE e.severity
            WHEN 'CRITICAL' THEN 0
            WHEN 'HIGH' THEN 1
            WHEN 'MEDIUM' THEN 2
            ELSE 3
          END,
          COALESCE(e.due_date, '9999-12-31'),
          e.created_at DESC
        `,
      )
      .bind(...bindings)
      .all<Row>();

    return (result.results || []).map(
      this.mapException,
    );
  }

  async getException(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
  }) {
    const row = await this.db
      .prepare(
        `
        SELECT
          e.*,
          l.liability_code,
          l.liability_name,
          s.instruction_number,
          COALESCE(owner.name, e.owner_user_id) AS owner_name,
          COALESCE(resolver.name, e.resolved_by) AS resolved_by_name
        FROM finance_statutory_exceptions e
        LEFT JOIN finance_statutory_liabilities l
          ON l.id = e.statutory_liability_id
        LEFT JOIN finance_statutory_settlement_instructions s
          ON s.id = e.settlement_instruction_id
        LEFT JOIN users owner
          ON owner.id = e.owner_user_id
        LEFT JOIN users resolver
          ON resolver.id = e.resolved_by
        WHERE e.tenant_id = ?
          AND e.finance_tenant_id = ?
          AND e.organization_id = ?
          AND e.id = ?
        LIMIT 1
        `,
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.id,
      )
      .first<Row>();

    return row
      ? this.mapException(row)
      : null;
  }

  async updateException(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
    status:
      | "OPEN"
      | "IN_REVIEW"
      | "RESOLVED"
      | "DISMISSED";
    ownerUserId?: string | null;
    resolutionNotes?: string | null;
    userId: string | null;
  }) {
    const current = await this.getException({
      tenantId: params.tenantId,
      financeTenantId:
        params.financeTenantId,
      organizationId:
        params.organizationId,
      id: params.id,
    });

    if (!current) {
      throw new Error(
        "Statutory exception was not found.",
      );
    }

    const now = new Date().toISOString();
    const terminal = [
      "RESOLVED",
      "DISMISSED",
    ].includes(params.status);

    await this.db
      .prepare(
        `
        UPDATE finance_statutory_exceptions
        SET status = ?,
            owner_user_id = COALESCE(?, owner_user_id),
            resolution_notes = ?,
            resolved_at = CASE WHEN ? THEN ? ELSE NULL END,
            resolved_by = CASE WHEN ? THEN ? ELSE NULL END,
            updated_at = ?,
            updated_by = ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        `,
      )
      .bind(
        params.status,
        params.ownerUserId || null,
        params.resolutionNotes || null,
        terminal ? 1 : 0,
        terminal ? now : null,
        terminal ? 1 : 0,
        terminal ? params.userId : null,
        now,
        params.userId,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.id,
      )
      .run();

    return this.getException({
      tenantId: params.tenantId,
      financeTenantId:
        params.financeTenantId,
      organizationId:
        params.organizationId,
      id: params.id,
    });
  }

  private mapException(row: Row) {
    return {
      id: String(row.id),
      financialYearId:
        String(row.financial_year_id),
      statutoryLiabilityId:
        row.statutory_liability_id
          ? String(
              row.statutory_liability_id,
            )
          : null,
      settlementInstructionId:
        row.settlement_instruction_id
          ? String(
              row.settlement_instruction_id,
            )
          : null,
      exceptionCode:
        String(row.exception_code),
      title: String(row.title),
      description:
        row.description
          ? String(row.description)
          : null,
      exceptionType:
        String(row.exception_type),
      severity:
        String(row.severity),
      status:
        String(row.status),
      dueDate:
        row.due_date
          ? String(row.due_date)
          : null,
      ownerUserId:
        row.owner_user_id
          ? String(row.owner_user_id)
          : null,
      ownerName:
        row.owner_name
          ? String(row.owner_name)
          : null,
      resolutionNotes:
        row.resolution_notes
          ? String(row.resolution_notes)
          : null,
      resolvedAt:
        row.resolved_at
          ? String(row.resolved_at)
          : null,
      resolvedBy:
        row.resolved_by_name
          ? String(
              row.resolved_by_name,
            )
          : null,
      source:
        String(row.source),
      metadata:
        row.metadata_json
          ? JSON.parse(
              String(row.metadata_json),
            )
          : null,
      liabilityCode:
        row.liability_code
          ? String(row.liability_code)
          : null,
      liabilityName:
        row.liability_name
          ? String(row.liability_name)
          : null,
      instructionNumber:
        row.instruction_number
          ? String(
              row.instruction_number,
            )
          : null,
      createdAt:
        String(row.created_at),
      updatedAt:
        String(row.updated_at),
    };
  }
}
