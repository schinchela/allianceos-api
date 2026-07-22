type FinanceDatabase = D1Database;
type Binding = string | number | null;
type Row = Record<string, unknown>;

export class StatutoryReportRepository {
  constructor(
    private readonly db: FinanceDatabase,
  ) {}

  async overview(params: {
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

    const yearClause =
      params.financialYearId
        ? "AND financial_year_id = ?"
        : "";

    if (params.financialYearId) {
      bindings.push(
        params.financialYearId,
      );
    }

    const liability = await this.db
      .prepare(
        `
        SELECT
          COUNT(*) AS liability_count,
          COALESCE(SUM(total_amount), 0) AS liability_amount,
          COALESCE(SUM(outstanding_amount), 0) AS outstanding_amount,
          SUM(
            CASE
              WHEN status IN ('OPEN', 'PARTIALLY_ALLOCATED')
               AND due_date < date('now')
              THEN 1 ELSE 0
            END
          ) AS overdue_count
        FROM finance_statutory_liabilities
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          ${yearClause}
        `,
      )
      .bind(...bindings)
      .first<Row>();

    const settlement = await this.db
      .prepare(
        `
        SELECT
          COUNT(*) AS instruction_count,
          COALESCE(SUM(total_amount), 0) AS instruction_amount,
          SUM(
            CASE WHEN status = 'PAID'
            THEN 1 ELSE 0 END
          ) AS paid_count,
          SUM(
            CASE WHEN status = 'FAILED'
            THEN 1 ELSE 0 END
          ) AS failed_count
        FROM finance_statutory_settlement_instructions
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          ${yearClause}
        `,
      )
      .bind(...bindings)
      .first<Row>();

    const exception = await this.db
      .prepare(
        `
        SELECT
          COUNT(*) AS exception_count,
          SUM(
            CASE WHEN status IN ('OPEN', 'IN_REVIEW')
            THEN 1 ELSE 0 END
          ) AS active_exception_count,
          SUM(
            CASE
              WHEN severity IN ('HIGH', 'CRITICAL')
               AND status IN ('OPEN', 'IN_REVIEW')
              THEN 1 ELSE 0
            END
          ) AS high_risk_count
        FROM finance_statutory_exceptions
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          ${yearClause}
        `,
      )
      .bind(...bindings)
      .first<Row>();

    const reconciliation =
      await this.db
        .prepare(
          `
          SELECT
            COUNT(*) AS reconciliation_count,
            SUM(
              CASE WHEN reconciliation_status = 'MATCHED'
              THEN 1 ELSE 0 END
            ) AS matched_count,
            SUM(
              CASE WHEN reconciliation_status <> 'MATCHED'
              THEN 1 ELSE 0 END
            ) AS mismatch_count,
            COALESCE(
              SUM(ABS(COALESCE(amount_difference, 0))),
              0
            ) AS total_difference
          FROM finance_statutory_reconciliations
          WHERE tenant_id = ?
            AND finance_tenant_id = ?
            AND organization_id = ?
            ${yearClause}
          `,
        )
        .bind(...bindings)
        .first<Row>();

    const byProvider = await this.db
      .prepare(
        `
        SELECT
          country_code,
          regime,
          adapter_code,
          COUNT(*) AS liability_count,
          COALESCE(SUM(total_amount), 0) AS total_amount,
          COALESCE(SUM(outstanding_amount), 0) AS outstanding_amount,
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
        GROUP BY
          country_code,
          regime,
          adapter_code
        ORDER BY outstanding_amount DESC, regime ASC
        `,
      )
      .bind(...bindings)
      .all<Row>();

    return {
      liability: {
        liabilityCount:
          Number(
            liability?.liability_count ||
              0,
          ),
        liabilityAmount:
          Number(
            liability?.liability_amount ||
              0,
          ),
        outstandingAmount:
          Number(
            liability?.outstanding_amount ||
              0,
          ),
        overdueCount:
          Number(
            liability?.overdue_count || 0,
          ),
      },
      settlement: {
        instructionCount:
          Number(
            settlement?.instruction_count ||
              0,
          ),
        instructionAmount:
          Number(
            settlement?.instruction_amount ||
              0,
          ),
        paidCount:
          Number(
            settlement?.paid_count || 0,
          ),
        failedCount:
          Number(
            settlement?.failed_count || 0,
          ),
      },
      exception: {
        exceptionCount:
          Number(
            exception?.exception_count ||
              0,
          ),
        activeExceptionCount:
          Number(
            exception?.active_exception_count ||
              0,
          ),
        highRiskCount:
          Number(
            exception?.high_risk_count ||
              0,
          ),
      },
      reconciliation: {
        reconciliationCount:
          Number(
            reconciliation?.reconciliation_count ||
              0,
          ),
        matchedCount:
          Number(
            reconciliation?.matched_count ||
              0,
          ),
        mismatchCount:
          Number(
            reconciliation?.mismatch_count ||
              0,
          ),
        totalDifference:
          Number(
            reconciliation?.total_difference ||
              0,
          ),
      },
      byProvider:
        byProvider.results || [],
    };
  }

  async liabilityAging(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId?: string | null;
  }) {
    const clauses = [
      "tenant_id = ?",
      "finance_tenant_id = ?",
      "organization_id = ?",
      "status IN ('OPEN', 'PARTIALLY_ALLOCATED')",
      "outstanding_amount > 0",
    ];

    const bindings: Binding[] = [
      params.tenantId,
      params.financeTenantId,
      params.organizationId,
    ];

    if (params.financialYearId) {
      clauses.push(
        "financial_year_id = ?",
      );
      bindings.push(
        params.financialYearId,
      );
    }

    const result = await this.db
      .prepare(
        `
        SELECT
          id,
          liability_code,
          liability_name,
          country_code,
          regime,
          adapter_code,
          period_from,
          period_to,
          due_date,
          outstanding_amount,
          currency_code,
          CAST(
            julianday(date('now')) -
            julianday(due_date)
            AS INTEGER
          ) AS days_overdue,
          CASE
            WHEN due_date >= date('now') THEN 'NOT_DUE'
            WHEN due_date >= date('now', '-30 day') THEN '1_TO_30'
            WHEN due_date >= date('now', '-60 day') THEN '31_TO_60'
            WHEN due_date >= date('now', '-90 day') THEN '61_TO_90'
            ELSE 'OVER_90'
          END AS aging_bucket
        FROM finance_statutory_liabilities
        WHERE ${clauses.join(" AND ")}
        ORDER BY due_date ASC, outstanding_amount DESC
        `,
      )
      .bind(...bindings)
      .all<Row>();

    const rows = (result.results || []).map(
      (row) => ({
        id: String(row.id),
        liabilityCode:
          String(row.liability_code),
        liabilityName:
          String(row.liability_name),
        countryCode:
          String(row.country_code),
        regime: String(row.regime),
        adapterCode:
          String(row.adapter_code),
        periodFrom:
          String(row.period_from),
        periodTo:
          String(row.period_to),
        dueDate:
          String(row.due_date),
        outstandingAmount:
          Number(
            row.outstanding_amount || 0,
          ),
        currencyCode:
          String(row.currency_code),
        daysOverdue:
          Number(row.days_overdue || 0),
        agingBucket:
          String(row.aging_bucket),
      }),
    );

    const bucketOrder = [
      "NOT_DUE",
      "1_TO_30",
      "31_TO_60",
      "61_TO_90",
      "OVER_90",
    ];

    return {
      rows,
      buckets: bucketOrder.map(
        (bucket) => ({
          bucket,
          count: rows.filter(
            (row) =>
              row.agingBucket === bucket,
          ).length,
          amount: rows
            .filter(
              (row) =>
                row.agingBucket === bucket,
            )
            .reduce(
              (total, row) =>
                total +
                row.outstandingAmount,
              0,
            ),
        }),
      ),
    };
  }

  async settlementRegister(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId?: string | null;
  }) {
    const clauses = [
      "s.tenant_id = ?",
      "s.finance_tenant_id = ?",
      "s.organization_id = ?",
    ];

    const bindings: Binding[] = [
      params.tenantId,
      params.financeTenantId,
      params.organizationId,
    ];

    if (params.financialYearId) {
      clauses.push(
        "s.financial_year_id = ?",
      );
      bindings.push(
        params.financialYearId,
      );
    }

    const result = await this.db
      .prepare(
        `
        SELECT
          s.id,
          s.instruction_number,
          s.country_code,
          s.regime,
          s.adapter_code,
          s.status,
          s.period_from,
          s.period_to,
          s.due_date,
          s.total_amount,
          s.currency_code,
          s.payment_reference,
          s.payment_voucher_id,
          s.submitted_at,
          s.paid_at,
          s.failed_at,
          s.created_at,
          COUNT(a.id) AS liability_count,
          r.reconciliation_status,
          r.payment_amount,
          r.amount_difference
        FROM finance_statutory_settlement_instructions s
        LEFT JOIN finance_statutory_settlement_allocations a
          ON a.settlement_instruction_id = s.id
        LEFT JOIN finance_statutory_reconciliations r
          ON r.settlement_instruction_id = s.id
        WHERE ${clauses.join(" AND ")}
        GROUP BY s.id
        ORDER BY s.created_at DESC
        `,
      )
      .bind(...bindings)
      .all<Row>();

    return (result.results || []).map(
      (row) => ({
        id: String(row.id),
        instructionNumber:
          String(
            row.instruction_number,
          ),
        countryCode:
          String(row.country_code),
        regime:
          String(row.regime),
        adapterCode:
          String(row.adapter_code),
        status:
          String(row.status),
        periodFrom:
          String(row.period_from),
        periodTo:
          String(row.period_to),
        dueDate:
          row.due_date
            ? String(row.due_date)
            : null,
        totalAmount:
          Number(row.total_amount || 0),
        currencyCode:
          String(row.currency_code),
        paymentReference:
          row.payment_reference
            ? String(
                row.payment_reference,
              )
            : null,
        paymentVoucherId:
          row.payment_voucher_id
            ? String(
                row.payment_voucher_id,
              )
            : null,
        liabilityCount:
          Number(
            row.liability_count || 0,
          ),
        reconciliationStatus:
          row.reconciliation_status
            ? String(
                row.reconciliation_status,
              )
            : null,
        paymentAmount:
          row.payment_amount === null ||
          row.payment_amount === undefined
            ? null
            : Number(row.payment_amount),
        amountDifference:
          row.amount_difference === null ||
          row.amount_difference === undefined
            ? null
            : Number(
                row.amount_difference,
              ),
        submittedAt:
          row.submitted_at
            ? String(row.submitted_at)
            : null,
        paidAt:
          row.paid_at
            ? String(row.paid_at)
            : null,
        failedAt:
          row.failed_at
            ? String(row.failed_at)
            : null,
        createdAt:
          String(row.created_at),
      }),
    );
  }

  async auditEvidence(params: {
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

    const yearClause =
      params.financialYearId
        ? "AND s.financial_year_id = ?"
        : "";

    if (params.financialYearId) {
      bindings.push(
        params.financialYearId,
      );
    }

    const events = await this.db
      .prepare(
        `
        SELECT
          e.id,
          s.instruction_number,
          s.adapter_code,
          e.event_type,
          e.from_status,
          e.to_status,
          e.reference_number,
          e.remarks,
          e.created_at,
          COALESCE(u.name, e.created_by) AS created_by_name
        FROM finance_statutory_settlement_events e
        INNER JOIN finance_statutory_settlement_instructions s
          ON s.id = e.settlement_instruction_id
        LEFT JOIN users u
          ON u.id = e.created_by
        WHERE e.tenant_id = ?
          AND e.finance_tenant_id = ?
          AND e.organization_id = ?
          ${yearClause}
        ORDER BY e.created_at DESC
        `,
      )
      .bind(...bindings)
      .all<Row>();

    return (events.results || []).map(
      (row) => ({
        id: String(row.id),
        instructionNumber:
          String(
            row.instruction_number,
          ),
        adapterCode:
          String(row.adapter_code),
        eventType:
          String(row.event_type),
        fromStatus:
          row.from_status
            ? String(row.from_status)
            : null,
        toStatus:
          row.to_status
            ? String(row.to_status)
            : null,
        referenceNumber:
          row.reference_number
            ? String(
                row.reference_number,
              )
            : null,
        remarks:
          row.remarks
            ? String(row.remarks)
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
}
