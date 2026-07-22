type FinanceDatabase = D1Database;
type Binding = string | number | null;
type Row = Record<string, unknown>;

export type StatutoryReconciliationStatus =
  | "PENDING"
  | "MATCHED"
  | "AMOUNT_MISMATCH"
  | "REFERENCE_MISMATCH"
  | "STATUS_MISMATCH"
  | "MISSING_PAYMENT"
  | "REVIEW_REQUIRED";

export interface UpsertStatutoryReconciliationInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  settlementInstructionId: string;
  paymentVoucherId?: string | null;
  reconciliationStatus:
    StatutoryReconciliationStatus;
  instructionAmount: number;
  paymentAmount?: number | null;
  amountDifference?: number | null;
  instructionReference?: string | null;
  paymentReference?: string | null;
  expectedStatus?: string | null;
  observedStatus?: string | null;
  evidence?: Record<string, unknown>;
  userId: string | null;
}

export class StatutoryReconciliationRepository {
  constructor(
    private readonly db: FinanceDatabase,
  ) {}

  async sourceInstructions(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId?: string | null;
  }) {
    const clauses = [
      "s.tenant_id = ?",
      "s.finance_tenant_id = ?",
      "s.organization_id = ?",
      "s.status IN ('SUBMITTED', 'PAID', 'FAILED')",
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
          s.financial_year_id,
          s.instruction_number,
          s.country_code,
          s.regime,
          s.adapter_code,
          s.status,
          s.total_amount,
          s.currency_code,
          s.payment_reference,
          s.payment_voucher_id,
          s.submitted_at,
          s.paid_at,
          s.failed_at
        FROM finance_statutory_settlement_instructions s
        WHERE ${clauses.join(" AND ")}
        ORDER BY s.updated_at DESC
        `,
      )
      .bind(...bindings)
      .all<Row>();

    return result.results || [];
  }

  async paymentEvidence(
    paymentVoucherId: string,
  ) {
    const candidateQueries = [
      `
      SELECT
        id,
        voucher_number,
        total_amount,
        reference_number,
        status
      FROM finance_payment_vouchers
      WHERE id = ?
      LIMIT 1
      `,
      `
      SELECT
        id,
        voucher_number,
        amount AS total_amount,
        reference_number,
        status
      FROM finance_payments
      WHERE id = ?
      LIMIT 1
      `,
    ];

    for (const query of candidateQueries) {
      try {
        const row = await this.db
          .prepare(query)
          .bind(paymentVoucherId)
          .first<Row>();

        if (row) {
          return row;
        }
      } catch {
        // Different deployments may expose one canonical payment table only.
      }
    }

    return null;
  }

  async upsert(
    input: UpsertStatutoryReconciliationInput,
  ) {
    const now = new Date().toISOString();

    const existing = await this.db
      .prepare(
        `
        SELECT id
        FROM finance_statutory_reconciliations
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND settlement_instruction_id = ?
        LIMIT 1
        `,
      )
      .bind(
        input.tenantId,
        input.financeTenantId,
        input.organizationId,
        input.settlementInstructionId,
      )
      .first<{ id: string }>();

    const id =
      existing?.id ||
      `fsr_${crypto.randomUUID().replace(/-/g, "")}`;

    if (existing) {
      await this.db
        .prepare(
          `
          UPDATE finance_statutory_reconciliations
          SET payment_voucher_id = ?,
              reconciliation_status = ?,
              instruction_amount = ?,
              payment_amount = ?,
              amount_difference = ?,
              instruction_reference = ?,
              payment_reference = ?,
              expected_status = ?,
              observed_status = ?,
              matched_at = CASE
                WHEN ? = 'MATCHED'
                THEN COALESCE(matched_at, ?)
                ELSE NULL
              END,
              evidence_json = ?,
              updated_at = ?,
              updated_by = ?
          WHERE id = ?
          `,
        )
        .bind(
          input.paymentVoucherId || null,
          input.reconciliationStatus,
          input.instructionAmount,
          input.paymentAmount ?? null,
          input.amountDifference ?? null,
          input.instructionReference || null,
          input.paymentReference || null,
          input.expectedStatus || null,
          input.observedStatus || null,
          input.reconciliationStatus,
          now,
          input.evidence
            ? JSON.stringify(input.evidence)
            : null,
          now,
          input.userId,
          id,
        )
        .run();
    } else {
      await this.db
        .prepare(
          `
          INSERT INTO finance_statutory_reconciliations (
            id,
            tenant_id,
            finance_tenant_id,
            organization_id,
            financial_year_id,
            settlement_instruction_id,
            payment_voucher_id,
            reconciliation_status,
            instruction_amount,
            payment_amount,
            amount_difference,
            instruction_reference,
            payment_reference,
            expected_status,
            observed_status,
            matched_at,
            evidence_json,
            created_at,
            created_by,
            updated_at,
            updated_by
          )
          VALUES (
            ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
            CASE WHEN ? = 'MATCHED' THEN ? ELSE NULL END,
            ?, ?, ?, ?, ?
          )
          `,
        )
        .bind(
          id,
          input.tenantId,
          input.financeTenantId,
          input.organizationId,
          input.financialYearId,
          input.settlementInstructionId,
          input.paymentVoucherId || null,
          input.reconciliationStatus,
          input.instructionAmount,
          input.paymentAmount ?? null,
          input.amountDifference ?? null,
          input.instructionReference || null,
          input.paymentReference || null,
          input.expectedStatus || null,
          input.observedStatus || null,
          input.reconciliationStatus,
          now,
          input.evidence
            ? JSON.stringify(input.evidence)
            : null,
          now,
          input.userId,
          now,
          input.userId,
        )
        .run();
    }

    return this.getById({
      tenantId: input.tenantId,
      financeTenantId:
        input.financeTenantId,
      organizationId:
        input.organizationId,
      id,
    });
  }

  async list(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId?: string | null;
    status?: string | null;
  }) {
    const clauses = [
      "r.tenant_id = ?",
      "r.finance_tenant_id = ?",
      "r.organization_id = ?",
    ];

    const bindings: Binding[] = [
      params.tenantId,
      params.financeTenantId,
      params.organizationId,
    ];

    if (params.financialYearId) {
      clauses.push(
        "r.financial_year_id = ?",
      );
      bindings.push(
        params.financialYearId,
      );
    }

    if (params.status) {
      clauses.push(
        "r.reconciliation_status = ?",
      );
      bindings.push(params.status);
    }

    const result = await this.db
      .prepare(
        `
        SELECT
          r.*,
          s.instruction_number,
          s.country_code,
          s.regime,
          s.adapter_code,
          s.status AS instruction_status,
          s.currency_code
        FROM finance_statutory_reconciliations r
        INNER JOIN finance_statutory_settlement_instructions s
          ON s.id = r.settlement_instruction_id
        WHERE ${clauses.join(" AND ")}
        ORDER BY
          CASE r.reconciliation_status
            WHEN 'MISSING_PAYMENT' THEN 0
            WHEN 'AMOUNT_MISMATCH' THEN 1
            WHEN 'REFERENCE_MISMATCH' THEN 2
            WHEN 'STATUS_MISMATCH' THEN 3
            WHEN 'REVIEW_REQUIRED' THEN 4
            WHEN 'PENDING' THEN 5
            ELSE 6
          END,
          r.updated_at DESC
        `,
      )
      .bind(...bindings)
      .all<Row>();

    return (result.results || []).map(
      this.mapRow,
    );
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

    const yearClause =
      params.financialYearId
        ? "AND financial_year_id = ?"
        : "";

    if (params.financialYearId) {
      bindings.push(
        params.financialYearId,
      );
    }

    const row = await this.db
      .prepare(
        `
        SELECT
          COUNT(*) AS total_count,
          SUM(
            CASE WHEN reconciliation_status = 'MATCHED'
            THEN 1 ELSE 0 END
          ) AS matched_count,
          SUM(
            CASE WHEN reconciliation_status <> 'MATCHED'
            THEN 1 ELSE 0 END
          ) AS exception_count,
          SUM(
            CASE WHEN reconciliation_status = 'MISSING_PAYMENT'
            THEN 1 ELSE 0 END
          ) AS missing_payment_count,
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

    return {
      totalCount:
        Number(row?.total_count || 0),
      matchedCount:
        Number(row?.matched_count || 0),
      exceptionCount:
        Number(row?.exception_count || 0),
      missingPaymentCount:
        Number(
          row?.missing_payment_count || 0,
        ),
      totalDifference:
        Number(row?.total_difference || 0),
    };
  }

  async review(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
    notes: string;
    userId: string | null;
  }) {
    const now = new Date().toISOString();

    await this.db
      .prepare(
        `
        UPDATE finance_statutory_reconciliations
        SET reconciliation_status = 'REVIEW_REQUIRED',
            reviewed_at = ?,
            reviewed_by = ?,
            review_notes = ?,
            updated_at = ?,
            updated_by = ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        `,
      )
      .bind(
        now,
        params.userId,
        params.notes,
        now,
        params.userId,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.id,
      )
      .run();

    return this.getById({
      tenantId: params.tenantId,
      financeTenantId:
        params.financeTenantId,
      organizationId:
        params.organizationId,
      id: params.id,
    });
  }

  async getById(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
  }) {
    const row = await this.db
      .prepare(
        `
        SELECT
          r.*,
          s.instruction_number,
          s.country_code,
          s.regime,
          s.adapter_code,
          s.status AS instruction_status,
          s.currency_code
        FROM finance_statutory_reconciliations r
        INNER JOIN finance_statutory_settlement_instructions s
          ON s.id = r.settlement_instruction_id
        WHERE r.tenant_id = ?
          AND r.finance_tenant_id = ?
          AND r.organization_id = ?
          AND r.id = ?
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
      ? this.mapRow(row)
      : null;
  }

  private mapRow(row: Row) {
    return {
      id: String(row.id),
      financialYearId:
        String(row.financial_year_id),
      settlementInstructionId:
        String(
          row.settlement_instruction_id,
        ),
      paymentVoucherId:
        row.payment_voucher_id
          ? String(
              row.payment_voucher_id,
            )
          : null,
      reconciliationStatus:
        String(
          row.reconciliation_status,
        ),
      instructionAmount:
        Number(row.instruction_amount || 0),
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
      instructionReference:
        row.instruction_reference
          ? String(
              row.instruction_reference,
            )
          : null,
      paymentReference:
        row.payment_reference
          ? String(
              row.payment_reference,
            )
          : null,
      expectedStatus:
        row.expected_status
          ? String(row.expected_status)
          : null,
      observedStatus:
        row.observed_status
          ? String(row.observed_status)
          : null,
      instructionNumber:
        String(
          row.instruction_number,
        ),
      countryCode:
        String(row.country_code),
      regime: String(row.regime),
      adapterCode:
        String(row.adapter_code),
      instructionStatus:
        String(
          row.instruction_status,
        ),
      currencyCode:
        String(row.currency_code),
      matchedAt:
        row.matched_at
          ? String(row.matched_at)
          : null,
      reviewedAt:
        row.reviewed_at
          ? String(row.reviewed_at)
          : null,
      reviewedBy:
        row.reviewed_by
          ? String(row.reviewed_by)
          : null,
      reviewNotes:
        row.review_notes
          ? String(row.review_notes)
          : null,
      evidence:
        row.evidence_json
          ? JSON.parse(
              String(row.evidence_json),
            )
          : null,
      createdAt:
        String(row.created_at),
      updatedAt:
        String(row.updated_at),
    };
  }
}
