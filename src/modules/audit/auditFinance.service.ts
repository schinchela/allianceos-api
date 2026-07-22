export interface AuditPostingFilters {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId?: string | null;
  status?: string | null;
  sourceEngine?: string | null;
  search?: string | null;
  limit?: number;
  offset?: number;
}

export class AuditFinanceService {
  constructor(
    private readonly db: D1Database,
  ) {}

  async getWorkspace(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId?: string | null;
  }) {
    const bindings: unknown[] = [
      params.tenantId,
      params.financeTenantId,
      params.organizationId,
    ];

    let financialYearClause = "";

    if (params.financialYearId) {
      financialYearClause =
        "AND financial_year_id = ?";
      bindings.push(
        params.financialYearId,
      );
    }

    const summary = await this.db
      .prepare(
        `
        SELECT
          COUNT(*) AS total_postings,
          SUM(
            CASE
              WHEN status = 'POSTED'
              THEN 1
              ELSE 0
            END
          ) AS posted_count,
          SUM(
            CASE
              WHEN reversed_at IS NOT NULL
              THEN 1
              ELSE 0
            END
          ) AS reversed_count,
          SUM(
            CASE
              WHEN status = 'FAILED'
              THEN 1
              ELSE 0
            END
          ) AS failed_count,
          COALESCE(
            SUM(total_debit),
            0
          ) AS total_debit,
          COALESCE(
            SUM(total_credit),
            0
          ) AS total_credit
        FROM finance_posting_requests
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND deleted_at IS NULL
          ${financialYearClause}
        `,
      )
      .bind(...bindings)
      .first<any>();

    const engagementSummary =
      await this.db
        .prepare(
          `
          SELECT
            COUNT(*) AS total_engagements,
            SUM(
              CASE
                WHEN status IN (
                  'OPEN',
                  'IN_PROGRESS',
                  'READY_TO_CLOSE',
                  'REOPENED'
                )
                THEN 1
                ELSE 0
              END
            ) AS active_engagements,
            COALESCE(
              SUM(open_exception_count),
              0
            ) AS open_exceptions,
            COALESCE(
              SUM(audited_sample_count),
              0
            ) AS audited_samples,
            COALESCE(
              SUM(selected_sample_count),
              0
            ) AS selected_samples
          FROM finance_audit_engagements
          WHERE tenant_id = ?
            AND finance_tenant_id = ?
            AND organization_id = ?
            ${
              params.financialYearId
                ? "AND financial_year_id = ?"
                : ""
            }
          `,
        )
        .bind(...bindings)
        .first<any>()
        .catch(() => null);

    const recent = await this.db
      .prepare(
        `
        SELECT
          id,
          source_engine,
          source_type,
          source_id,
          posting_date,
          reference_number,
          narration,
          status,
          total_debit,
          total_credit,
          posted_at,
          reversed_at,
          created_at
        FROM finance_posting_requests
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND deleted_at IS NULL
          ${financialYearClause}
        ORDER BY
          COALESCE(
            reversed_at,
            posted_at,
            created_at
          ) DESC
        LIMIT 12
        `,
      )
      .bind(...bindings)
      .all<any>();

    return {
      scope: {
        organizationId:
          params.organizationId,
        financialYearId:
          params.financialYearId || null,
      },
      postings: {
        total:
          Number(
            summary?.total_postings || 0,
          ),
        posted:
          Number(
            summary?.posted_count || 0,
          ),
        reversed:
          Number(
            summary?.reversed_count || 0,
          ),
        failed:
          Number(
            summary?.failed_count || 0,
          ),
        totalDebit:
          Number(
            summary?.total_debit || 0,
          ),
        totalCredit:
          Number(
            summary?.total_credit || 0,
          ),
      },
      engagements: {
        total:
          Number(
            engagementSummary
              ?.total_engagements || 0,
          ),
        active:
          Number(
            engagementSummary
              ?.active_engagements || 0,
          ),
        openExceptions:
          Number(
            engagementSummary
              ?.open_exceptions || 0,
          ),
        auditedSamples:
          Number(
            engagementSummary
              ?.audited_samples || 0,
          ),
        selectedSamples:
          Number(
            engagementSummary
              ?.selected_samples || 0,
          ),
      },
      recentPostings:
        recent.results || [],
      scopeDefinition: {
        included:
          "All Finance posting requests and resulting Finance evidence.",
        excluded:
          "Membership, HRM, Administration and non-Finance operational records.",
      },
    };
  }

  async listPostings(
    filters: AuditPostingFilters,
  ) {
    const conditions = [
      "tenant_id = ?",
      "finance_tenant_id = ?",
      "organization_id = ?",
      "deleted_at IS NULL",
    ];

    const bindings: unknown[] = [
      filters.tenantId,
      filters.financeTenantId,
      filters.organizationId,
    ];

    if (filters.financialYearId) {
      conditions.push(
        "financial_year_id = ?",
      );
      bindings.push(
        filters.financialYearId,
      );
    }

    if (filters.status) {
      conditions.push("status = ?");
      bindings.push(filters.status);
    }

    if (filters.sourceEngine) {
      conditions.push(
        "source_engine = ?",
      );
      bindings.push(
        filters.sourceEngine,
      );
    }

    if (filters.search) {
      conditions.push(
        `(
          id LIKE ?
          OR source_id LIKE ?
          OR reference_number LIKE ?
          OR narration LIKE ?
        )`,
      );

      const search =
        `%${filters.search}%`;

      bindings.push(
        search,
        search,
        search,
        search,
      );
    }

    const limit = Math.min(
      Math.max(
        Number(filters.limit || 50),
        1,
      ),
      200,
    );
    const offset = Math.max(
      Number(filters.offset || 0),
      0,
    );

    const where =
      conditions.join(" AND ");

    const [rows, count] =
      await Promise.all([
        this.db
          .prepare(
            `
            SELECT
              id,
              source_engine,
              source_type,
              source_id,
              posting_date,
              financial_year_id,
              reference_number,
              narration,
              status,
              total_debit,
              total_credit,
              difference,
              validated_at,
              validated_by,
              posted_at,
              posted_by,
              reversed_at,
              reversed_by,
              reversal_reason,
              failure_reason,
              created_at,
              created_by,
              updated_at
            FROM finance_posting_requests
            WHERE ${where}
            ORDER BY
              posting_date DESC,
              created_at DESC
            LIMIT ?
            OFFSET ?
            `,
          )
          .bind(
            ...bindings,
            limit,
            offset,
          )
          .all<any>(),
        this.db
          .prepare(
            `
            SELECT
              COUNT(*) AS total
            FROM finance_posting_requests
            WHERE ${where}
            `,
          )
          .bind(...bindings)
          .first<{ total: number }>(),
      ]);

    return {
      rows: rows.results || [],
      pagination: {
        total:
          Number(count?.total || 0),
        limit,
        offset,
      },
    };
  }

  async getPostingVoucherEvidence(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    postingRequestId: string;
  }) {
    const posting = await this.db
      .prepare(
        `
        SELECT
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          financial_year_id,
          source_engine,
          source_type,
          source_id,
          posting_date,
          accounting_period_id,
          reference_number,
          narration,
          status,
          total_debit,
          total_credit,
          difference,
          validated_at,
          validated_by,
          posted_at,
          posted_by,
          reversed_at,
          reversed_by,
          reversal_reason,
          failure_reason,
          created_at,
          created_by,
          updated_at
        FROM finance_posting_requests
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
          AND deleted_at IS NULL
        LIMIT 1
        `,
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.postingRequestId,
      )
      .first<any>();

    if (!posting) {
      throw new Error("Finance posting request was not found.");
    }

    const sourceType = String(
      posting.source_type || "",
    )
      .trim()
      .toUpperCase();

    const sourceId = String(
      posting.source_id || "",
    ).trim();

    let voucher:
      | {
          type: string;
          label: string;
          header: Record<string, unknown>;
          lines: Array<Record<string, unknown>>;
        }
      | null = null;


    if (sourceType === "JOURNAL") {
      const header = await this.db
        .prepare(
          `
          SELECT
            id,
            financial_year_id,
            voucher_number,
            voucher_date,
            reference_number,
            narration,
            status,
            total_debit,
            total_credit,
            difference,
            posting_request_id,
            posted_at,
            posted_by,
            cancelled_at,
            cancelled_by,
            cancellation_reason,
            created_at,
            created_by,
            updated_at,
            updated_by
          FROM finance_journal_vouchers
          WHERE tenant_id = ?
            AND finance_tenant_id = ?
            AND organization_id = ?
            AND (
              id = ?
              OR posting_request_id = ?
            )
          ORDER BY
            CASE
              WHEN id = ? THEN 0
              ELSE 1
            END
          LIMIT 1
          `,
        )
        .bind(
          params.tenantId,
          params.financeTenantId,
          params.organizationId,
          sourceId,
          posting.id,
          sourceId,
        )
        .first<Record<string, unknown>>();

      const journalVoucherId = String(
        header?.id || sourceId,
      );

      const lines = await this.db
        .prepare(
          `
          SELECT
            id,
            line_number,
            account_id,
            line_type,
            debit,
            credit,
            amount,
            narration,
            party_id,
            cost_center_id,
            project_id,
            created_at,
            created_by
          FROM finance_journal_voucher_lines
          WHERE tenant_id = ?
            AND finance_tenant_id = ?
            AND organization_id = ?
            AND journal_voucher_id = ?
          ORDER BY line_number ASC
          `,
        )
        .bind(
          params.tenantId,
          params.financeTenantId,
          params.organizationId,
          journalVoucherId,
        )
        .all<Record<string, unknown>>();

      if (header) {
        voucher = {
          type: sourceType,
          label: "Journal Voucher",
          header,
          lines: lines.results || [],
        };
      }
    }

    if (sourceType === "PURCHASE_INVOICE") {
      const header = await this.db
        .prepare(
          `
          SELECT
            id,
            invoice_number,
            invoice_date,
            vendor_id,
            source_type,
            purchase_order_id,
            grn_id,
            status,
            net_amount,
            total_tax_amount,
            total_amount,
            posting_request_id,
            financial_year_id,
            created_at,
            created_by
          FROM finance_purchase_invoices
          WHERE tenant_id = ?
            AND finance_tenant_id = ?
            AND organization_id = ?
            AND (
              id = ?
              OR posting_request_id = ?
            )
          ORDER BY
            CASE
              WHEN id = ? THEN 0
              ELSE 1
            END
          LIMIT 1
          `,
        )
        .bind(
          params.tenantId,
          params.financeTenantId,
          params.organizationId,
          sourceId,
          posting.id,
          sourceId,
        )
        .first<Record<string, unknown>>();

      const lines = await this.db
        .prepare(
          `
          SELECT
            id,
            item_type,
            description,
            quantity,
            rate,
            tax_rate,
            tax_amount,
            net_amount,
            gross_amount,
            tax_profile_id,
            hsn_sac_code,
            tax_treatment,
            reverse_charge,
            itc_eligible,
            source_grn_line_id,
            source_po_line_id,
            debit_account_id,
            input_tax_account_id,
            created_at,
            created_by
          FROM finance_purchase_invoice_lines
          WHERE tenant_id = ?
            AND finance_tenant_id = ?
            AND organization_id = ?
            AND purchase_invoice_id = ?
          ORDER BY created_at ASC
          `,
        )
        .bind(
          params.tenantId,
          params.financeTenantId,
          params.organizationId,
          String(header?.id || sourceId),
        )
        .all<Record<string, unknown>>();

      if (header) {
        voucher = {
          type: sourceType,
          label: "Purchase Invoice",
          header,
          lines: lines.results || [],
        };
      }
    }

    return {
      posting,
      voucher,
      sourceResolution: {
        sourceType,
        sourceId,
        resolved: Boolean(voucher),
        message: voucher
          ? "The original Finance voucher was resolved inside the sealed Audit workspace."
          : sourceType === "PURCHASE_INVOICE"
            ? "The posting is classified as a Purchase Invoice, but no matching invoice was found by source document ID or posting request ID."
            : sourceType === "JOURNAL"
              ? "The posting is classified as a Journal Voucher, but no matching journal was found by source document ID or posting request ID."
              : `A read-only voucher projection is not yet registered for ${sourceType || "this source type"}.`,
      },
    };
  }

}
