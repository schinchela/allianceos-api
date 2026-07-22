type FinanceDatabase = D1Database;
type Binding = string | number | null;
type Row = Record<string, unknown>;

export interface PersistSettlementInstructionInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  countryCode: string;
  regime: string;
  adapterCode: string;
  jurisdictionCode?: string | null;
  periodFrom: string;
  periodTo: string;
  dueDate?: string | null;
  totalAmount: number;
  currencyCode: string;
  paymentReference?: string | null;
  providerReason: string;
  providerPayload: unknown;
  metadata?: Record<string, unknown>;
  liabilityIds: string[];
  userId: string | null;
}

export class StatutorySettlementInstructionRepository {
  constructor(
    private readonly db: FinanceDatabase,
  ) {}

  async create(
    input: PersistSettlementInstructionInput,
  ) {
    const now = new Date().toISOString();
    const id =
      `fssi_${crypto.randomUUID().replace(/-/g, "")}`;

    const counter = await this.db
      .prepare(
        `
        SELECT COUNT(*) + 1 AS next_number
        FROM finance_statutory_settlement_instructions
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND financial_year_id = ?
        `,
      )
      .bind(
        input.tenantId,
        input.financeTenantId,
        input.organizationId,
        input.financialYearId,
      )
      .first<{ next_number: number }>();

    const instructionNumber =
      `SSI-${String(
        Number(counter?.next_number || 1),
      ).padStart(5, "0")}`;

    await this.db
      .prepare(
        `
        INSERT INTO finance_statutory_settlement_instructions (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          financial_year_id,
          instruction_number,
          country_code,
          regime,
          adapter_code,
          jurisdiction_code,
          status,
          period_from,
          period_to,
          due_date,
          total_amount,
          currency_code,
          payment_reference,
          provider_reason,
          provider_payload_json,
          metadata_json,
          created_at,
          created_by,
          updated_at,
          updated_by
        )
        VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'GENERATED',
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        )
        `,
      )
      .bind(
        id,
        input.tenantId,
        input.financeTenantId,
        input.organizationId,
        input.financialYearId,
        instructionNumber,
        input.countryCode,
        input.regime,
        input.adapterCode,
        input.jurisdictionCode || null,
        input.periodFrom,
        input.periodTo,
        input.dueDate || null,
        input.totalAmount,
        input.currencyCode,
        input.paymentReference || null,
        input.providerReason,
        JSON.stringify(input.providerPayload),
        input.metadata
          ? JSON.stringify(input.metadata)
          : null,
        now,
        input.userId,
        now,
        input.userId,
      )
      .run();

    for (const liabilityId of input.liabilityIds) {
      const liability = await this.db
        .prepare(
          `
          SELECT outstanding_amount
          FROM finance_statutory_liabilities
          WHERE tenant_id = ?
            AND finance_tenant_id = ?
            AND organization_id = ?
            AND id = ?
          LIMIT 1
          `,
        )
        .bind(
          input.tenantId,
          input.financeTenantId,
          input.organizationId,
          liabilityId,
        )
        .first<{ outstanding_amount: number }>();

      if (!liability) {
        throw new Error(
          `Statutory liability ${liabilityId} was not found.`,
        );
      }

      const allocationId =
        `fssa_${crypto.randomUUID().replace(/-/g, "")}`;

      await this.db
        .prepare(
          `
          INSERT INTO finance_statutory_settlement_allocations (
            id,
            tenant_id,
            finance_tenant_id,
            organization_id,
            settlement_instruction_id,
            statutory_liability_id,
            allocated_amount,
            created_at,
            created_by
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          `,
        )
        .bind(
          allocationId,
          input.tenantId,
          input.financeTenantId,
          input.organizationId,
          id,
          liabilityId,
          Number(liability.outstanding_amount || 0),
          now,
          input.userId,
        )
        .run();

      await this.db
        .prepare(
          `
          UPDATE finance_statutory_liabilities
          SET allocated_amount = outstanding_amount,
              outstanding_amount = 0,
              status = 'ALLOCATED',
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
          input.userId,
          input.tenantId,
          input.financeTenantId,
          input.organizationId,
          liabilityId,
        )
        .run();
    }

    return this.getById({
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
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

    if (params.status) {
      clauses.push("s.status = ?");
      bindings.push(params.status);
    }

    const result = await this.db
      .prepare(
        `
        SELECT
          s.*,
          COUNT(a.id) AS liability_count
        FROM finance_statutory_settlement_instructions s
        LEFT JOIN finance_statutory_settlement_allocations a
          ON a.settlement_instruction_id = s.id
        WHERE ${clauses.join(" AND ")}
        GROUP BY s.id
        ORDER BY s.created_at DESC
        `,
      )
      .bind(...bindings)
      .all<Row>();

    return (result.results || []).map(
      this.mapRow,
    );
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
        SELECT *
        FROM finance_statutory_settlement_instructions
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
      .first<Row>();

    if (!row) {
      return null;
    }

    const allocations = await this.db
      .prepare(
        `
        SELECT
          a.id,
          a.allocated_amount,
          l.id AS liability_id,
          l.liability_code,
          l.liability_name,
          l.period_from,
          l.period_to,
          l.due_date,
          l.total_amount,
          l.currency_code
        FROM finance_statutory_settlement_allocations a
        INNER JOIN finance_statutory_liabilities l
          ON l.id = a.statutory_liability_id
        WHERE a.settlement_instruction_id = ?
        ORDER BY l.due_date, l.liability_code
        `,
      )
      .bind(params.id)
      .all<Row>();

    return {
      ...this.mapRow(row),
      allocations:
        allocations.results || [],
    };
  }

  async linkPaymentVoucher(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    instructionId: string;
    paymentVoucherId: string;
    referenceNumber?: string | null;
    userId: string | null;
  }) {
    const current = await this.getById({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.instructionId,
    });

    if (!current) {
      throw new Error(
        "Statutory settlement instruction was not found.",
      );
    }

    if (
      !["GENERATED", "FAILED"].includes(
        String(current.status),
      )
    ) {
      throw new Error(
        "Only generated or failed instructions can create a payment voucher.",
      );
    }

    const now = new Date().toISOString();

    await this.db
      .prepare(
        `
        UPDATE finance_statutory_settlement_instructions
        SET status = 'SUBMITTED',
            payment_voucher_id = ?,
            payment_reference = COALESCE(?, payment_reference),
            submitted_at = ?,
            failed_at = NULL,
            updated_at = ?,
            updated_by = ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        `,
      )
      .bind(
        params.paymentVoucherId,
        params.referenceNumber || null,
        now,
        now,
        params.userId,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.instructionId,
      )
      .run();

    await this.addEvent({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      instructionId: params.instructionId,
      eventType: "PAYMENT_VOUCHER_CREATED",
      fromStatus: String(current.status),
      toStatus: "SUBMITTED",
      referenceNumber:
        params.referenceNumber ||
        params.paymentVoucherId,
      remarks:
        "Finance payment voucher created from statutory settlement instruction.",
      payload: {
        paymentVoucherId:
          params.paymentVoucherId,
      },
      userId: params.userId,
    });

    return this.getById({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.instructionId,
    });
  }

  async updateLifecycle(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    instructionId: string;
    status:
      | "PAID"
      | "FAILED"
      | "CANCELLED";
    referenceNumber?: string | null;
    remarks?: string | null;
    payload?: unknown;
    userId: string | null;
  }) {
    const current = await this.getById({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.instructionId,
    });

    if (!current) {
      throw new Error(
        "Statutory settlement instruction was not found.",
      );
    }

    const allowed: Record<string, string[]> = {
      SUBMITTED: ["PAID", "FAILED", "CANCELLED"],
      GENERATED: ["CANCELLED"],
      FAILED: ["CANCELLED"],
    };

    if (
      !(
        allowed[String(current.status)] ||
        []
      ).includes(params.status)
    ) {
      throw new Error(
        `Settlement instruction cannot move from ${current.status} to ${params.status}.`,
      );
    }

    const now = new Date().toISOString();

    await this.db
      .prepare(
        `
        UPDATE finance_statutory_settlement_instructions
        SET status = ?,
            payment_reference = COALESCE(?, payment_reference),
            paid_at = CASE WHEN ? = 'PAID' THEN ? ELSE paid_at END,
            failed_at = CASE WHEN ? = 'FAILED' THEN ? ELSE failed_at END,
            cancelled_at = CASE WHEN ? = 'CANCELLED' THEN ? ELSE cancelled_at END,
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
        params.referenceNumber || null,
        params.status,
        now,
        params.status,
        now,
        params.status,
        now,
        now,
        params.userId,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.instructionId,
      )
      .run();

    if (params.status === "PAID") {
      await this.db
        .prepare(
          `
          UPDATE finance_statutory_liabilities
          SET status = 'PAID',
              updated_at = ?,
              updated_by = ?
          WHERE id IN (
            SELECT statutory_liability_id
            FROM finance_statutory_settlement_allocations
            WHERE settlement_instruction_id = ?
          )
          `,
        )
        .bind(
          now,
          params.userId,
          params.instructionId,
        )
        .run();
    }

    await this.addEvent({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      instructionId: params.instructionId,
      eventType:
        params.status === "PAID"
          ? "PAYMENT_CONFIRMED"
          : params.status === "FAILED"
            ? "PAYMENT_FAILED"
            : "INSTRUCTION_CANCELLED",
      fromStatus: String(current.status),
      toStatus: params.status,
      referenceNumber:
        params.referenceNumber || null,
      remarks: params.remarks || null,
      payload: params.payload,
      userId: params.userId,
    });

    return this.getById({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.instructionId,
    });
  }

  async listEvents(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    instructionId: string;
  }) {
    const result = await this.db
      .prepare(
        `
        SELECT
          e.id,
          e.event_type,
          e.from_status,
          e.to_status,
          e.reference_number,
          e.remarks,
          e.payload_json,
          e.created_at,
          COALESCE(u.name, e.created_by) AS created_by_name
        FROM finance_statutory_settlement_events e
        LEFT JOIN users u
          ON u.id = e.created_by
        WHERE e.tenant_id = ?
          AND e.finance_tenant_id = ?
          AND e.organization_id = ?
          AND e.settlement_instruction_id = ?
        ORDER BY e.created_at ASC
        `,
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.instructionId,
      )
      .all<Row>();

    return (result.results || []).map(
      (row) => ({
        id: String(row.id),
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
            ? String(row.reference_number)
            : null,
        remarks:
          row.remarks
            ? String(row.remarks)
            : null,
        payload: row.payload_json
          ? JSON.parse(
              String(row.payload_json),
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

  private async addEvent(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    instructionId: string;
    eventType: string;
    fromStatus?: string | null;
    toStatus?: string | null;
    referenceNumber?: string | null;
    remarks?: string | null;
    payload?: unknown;
    userId: string | null;
  }) {
    await this.db
      .prepare(
        `
        INSERT INTO finance_statutory_settlement_events (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          settlement_instruction_id,
          event_type,
          from_status,
          to_status,
          reference_number,
          remarks,
          payload_json,
          created_at,
          created_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
      )
      .bind(
        `fsse_${crypto.randomUUID().replace(/-/g, "")}`,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.instructionId,
        params.eventType,
        params.fromStatus || null,
        params.toStatus || null,
        params.referenceNumber || null,
        params.remarks || null,
        params.payload === undefined
          ? null
          : JSON.stringify(params.payload),
        new Date().toISOString(),
        params.userId,
      )
      .run();
  }

  private mapRow(row: Row) {
    return {
      id: String(row.id),
      financialYearId:
        String(row.financial_year_id),
      instructionNumber:
        String(row.instruction_number),
      countryCode:
        String(row.country_code),
      regime: String(row.regime),
      adapterCode:
        String(row.adapter_code),
      jurisdictionCode:
        row.jurisdiction_code
          ? String(row.jurisdiction_code)
          : null,
      status: String(row.status),
      periodFrom:
        String(row.period_from),
      periodTo:
        String(row.period_to),
      dueDate: row.due_date
        ? String(row.due_date)
        : null,
      totalAmount:
        Number(row.total_amount || 0),
      currencyCode:
        String(row.currency_code),
      paymentReference:
        row.payment_reference
          ? String(row.payment_reference)
          : null,
      providerReason:
        String(row.provider_reason),
      providerPayload:
        JSON.parse(
          String(
            row.provider_payload_json ||
              "{}",
          ),
        ),
      metadata: row.metadata_json
        ? JSON.parse(
            String(row.metadata_json),
          )
        : null,
      paymentVoucherId:
        row.payment_voucher_id
          ? String(row.payment_voucher_id)
          : null,
      liabilityCount:
        Number(row.liability_count || 0),
      createdAt:
        String(row.created_at),
      updatedAt:
        String(row.updated_at),
    };
  }
}
