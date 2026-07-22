type AuditDatabase = D1Database;

type RawRow = Record<string, unknown>;

type VoucherDefinition = {
  sourceTypes: string[];
  label: string;
  headerTable: string;
  lineTable?: string;
  lineParentColumn?: string;
  documentNumberFields: string[];
  documentDateFields: string[];
  amountFields: string[];
  partyFields: string[];
};

const DEFINITIONS: VoucherDefinition[] = [
  {
    sourceTypes: ["CONTRA"],
    label: "Contra Voucher",
    headerTable: "finance_contra_vouchers",
    documentNumberFields: ["voucher_number", "reference_number"],
    documentDateFields: ["voucher_date"],
    amountFields: ["amount"],
    partyFields: [],
  },
  {
    sourceTypes: ["RECEIPT"],
    label: "Receipt Voucher",
    headerTable: "finance_receipt_vouchers",
    lineTable: "finance_receipt_voucher_lines",
    lineParentColumn: "receipt_voucher_id",
    documentNumberFields: ["voucher_number", "reference_number"],
    documentDateFields: ["voucher_date"],
    amountFields: ["total_amount"],
    partyFields: ["payer_party_id"],
  },
  {
    sourceTypes: ["RECEIPT"],
    label: "Sales Receipt",
    headerTable: "finance_sales_receipts",
    lineTable: "finance_sales_receipt_lines",
    lineParentColumn: "sales_receipt_id",
    documentNumberFields: ["receipt_number", "reference_number"],
    documentDateFields: ["receipt_date"],
    amountFields: ["total_amount"],
    partyFields: ["customer_id"],
  },
  {
    sourceTypes: ["PAYMENT"],
    label: "Payment Voucher",
    headerTable: "finance_payment_vouchers",
    lineTable: "finance_payment_voucher_lines",
    lineParentColumn: "payment_voucher_id",
    documentNumberFields: ["voucher_number", "reference_number"],
    documentDateFields: ["voucher_date"],
    amountFields: ["total_amount"],
    partyFields: ["payee_party_id"],
  },
  {
    sourceTypes: ["PAYMENT"],
    label: "Purchase Payment",
    headerTable: "finance_purchase_payments",
    lineTable: "finance_purchase_payment_lines",
    lineParentColumn: "payment_id",
    documentNumberFields: ["payment_number", "reference_number"],
    documentDateFields: ["payment_date"],
    amountFields: ["total_amount"],
    partyFields: ["vendor_id", "supplier_id", "party_id"],
  },
  {
    sourceTypes: ["JOURNAL"],
    label: "Journal Voucher",
    headerTable: "finance_journal_vouchers",
    lineTable: "finance_journal_voucher_lines",
    lineParentColumn: "journal_voucher_id",
    documentNumberFields: ["voucher_number", "reference_number"],
    documentDateFields: ["voucher_date"],
    amountFields: ["total_debit", "total_credit"],
    partyFields: [],
  },
  {
    sourceTypes: ["SALES_INVOICE"],
    label: "Sales Invoice",
    headerTable: "finance_sales_invoices",
    lineTable: "finance_sales_invoice_lines",
    lineParentColumn: "sales_invoice_id",
    documentNumberFields: ["invoice_number", "reference_number"],
    documentDateFields: ["invoice_date"],
    amountFields: ["net_amount", "total_tax_amount", "total_amount"],
    partyFields: ["customer_id"],
  },
  {
    sourceTypes: ["PURCHASE_INVOICE"],
    label: "Purchase Invoice",
    headerTable: "finance_purchase_invoices",
    lineTable: "finance_purchase_invoice_lines",
    lineParentColumn: "purchase_invoice_id",
    documentNumberFields: ["invoice_number", "reference_number"],
    documentDateFields: ["invoice_date"],
    amountFields: ["net_amount", "total_tax_amount", "total_amount"],
    partyFields: ["vendor_id", "supplier_id"],
  },
  {
    sourceTypes: ["CREDIT_NOTE", "CREDIT_ADJUSTMENT"],
    label: "Credit Note",
    headerTable: "finance_credit_notes",
    lineTable: "finance_credit_note_lines",
    lineParentColumn: "credit_note_id",
    documentNumberFields: ["credit_note_number", "reference_number"],
    documentDateFields: ["credit_note_date"],
    amountFields: ["total_amount"],
    partyFields: ["party_id"],
  },
  {
    sourceTypes: ["DEBIT_NOTE", "DEBIT_ADJUSTMENT"],
    label: "Debit Note",
    headerTable: "finance_debit_notes",
    lineTable: "finance_debit_note_lines",
    lineParentColumn: "debit_note_id",
    documentNumberFields: ["debit_note_number", "reference_number"],
    documentDateFields: ["debit_note_date"],
    amountFields: ["total_amount"],
    partyFields: ["party_id"],
  },
];

function firstValue(
  row: RawRow,
  fields: string[],
): unknown {
  for (const field of fields) {
    const value = row[field];
    if (
      value !== null &&
      value !== undefined &&
      value !== ""
    ) {
      return value;
    }
  }
  return null;
}

function humanize(value: string): string {
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase(),
    );
}

export class AuditVoucherEvidenceService {
  constructor(
    private readonly db: AuditDatabase,
  ) {}

  async getEvidence(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    postingRequestId: string;
  }) {
    const posting = await this.db
      .prepare(
        `
        SELECT *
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
      .first<RawRow>();

    if (!posting) {
      throw new Error(
        "Finance posting request was not found.",
      );
    }

    const sourceType = String(
      posting.source_type || "",
    )
      .trim()
      .toUpperCase();

    const sourceId = String(
      posting.source_id || "",
    ).trim();

    const matchingDefinitions =
      DEFINITIONS.filter((definition) =>
        definition.sourceTypes.includes(
          sourceType,
        ),
      );

    let selected:
      | {
          definition: VoucherDefinition;
          header: RawRow;
          lines: RawRow[];
        }
      | null = null;

    for (const definition of matchingDefinitions) {
      const header = await this.safeFirst(
        `
        SELECT *
        FROM ${definition.headerTable}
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
        [
          params.tenantId,
          params.financeTenantId,
          params.organizationId,
          sourceId,
          params.postingRequestId,
          sourceId,
        ],
      );

      if (!header) {
        continue;
      }

      const lines =
        definition.lineTable &&
        definition.lineParentColumn
          ? await this.safeAll(
              `
              SELECT *
              FROM ${definition.lineTable}
              WHERE tenant_id = ?
                AND finance_tenant_id = ?
                AND organization_id = ?
                AND ${definition.lineParentColumn} = ?
              ORDER BY
                COALESCE(line_number, 0),
                created_at,
                id
              `,
              [
                params.tenantId,
                params.financeTenantId,
                params.organizationId,
                String(header.id),
              ],
            )
          : [];

      selected = {
        definition,
        header,
        lines,
      };
      break;
    }

    const postingLines =
      await this.getResolvedPostingLines({
        tenantId: params.tenantId,
        financeTenantId:
          params.financeTenantId,
        organizationId:
          params.organizationId,
        postingRequestId:
          params.postingRequestId,
      });

    const resolvedPosting =
      await this.resolveRow(
        posting,
        params,
      );

    if (!selected) {
      return {
        sourceType,
        sourceId,
        resolved: false,
        message:
          matchingDefinitions.length > 0
            ? `No matching ${humanize(
                sourceType,
              )} voucher was found by source document ID or posting request ID.`
            : `A sealed voucher definition is not registered for ${sourceType || "this source type"}.`,
        voucher: null,
        posting: {
          summary:
            this.buildPostingSummary(
              resolvedPosting,
            ),
          lines: postingLines,
          lifecycle:
            await this.getLifecycle(
              params,
              sourceId,
            ),
          technical:
            resolvedPosting,
        },
      };
    }

    const resolvedHeader =
      await this.resolveRow(
        selected.header,
        params,
      );

    const resolvedLines =
      await Promise.all(
        selected.lines.map((line) =>
          this.resolveRow(
            line,
            params,
          ),
        ),
      );

    return {
      sourceType,
      sourceId,
      resolved: true,
      message:
        `${selected.definition.label} was resolved inside the sealed Audit workspace.`,
      voucher: {
        type: sourceType,
        label:
          selected.definition.label,
        identity: {
          number:
            firstValue(
              resolvedHeader,
              selected.definition
                .documentNumberFields,
            ),
          date:
            firstValue(
              resolvedHeader,
              selected.definition
                .documentDateFields,
            ),
          status:
            resolvedHeader.status ??
            null,
          party:
            firstValue(
              resolvedHeader,
              selected.definition
                .partyFields,
            ),
        },
        amounts:
          selected.definition.amountFields
            .reduce<Record<string, unknown>>(
              (result, field) => {
                if (
                  resolvedHeader[field] !==
                  undefined
                ) {
                  result[field] =
                    resolvedHeader[field];
                }
                return result;
              },
              {},
            ),
        header:
          this.omitTechnical(
            resolvedHeader,
          ),
        lines:
          resolvedLines.map((line) =>
            this.omitTechnical(line),
          ),
        technical: {
          header:
            this.onlyTechnical(
              resolvedHeader,
            ),
          lines:
            resolvedLines.map((line) =>
              this.onlyTechnical(line),
            ),
        },
      },
      posting: {
        summary:
          this.buildPostingSummary(
            resolvedPosting,
          ),
        lines: postingLines,
        lifecycle:
          await this.getLifecycle(
            params,
            sourceId,
          ),
        technical:
          resolvedPosting,
      },
    };
  }

  private async getResolvedPostingLines(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    postingRequestId: string;
  }) {
    const rows = await this.safeAll(
      `
      SELECT
        le.id,
        le.transaction_date,
        le.narration,
        le.debit,
        le.credit,
        le.is_reversal,
        le.reversed_entry_id,
        a.account_code,
        a.account_name,
        a.account_type,
        p.party_code,
        p.display_name AS party_name,
        p.legal_name AS party_legal_name
      FROM finance_ledger_entries le
      INNER JOIN finance_accounts a
        ON a.id = le.account_id
       AND a.finance_tenant_id =
           le.finance_tenant_id
       AND a.organization_id =
           le.organization_id
       AND a.deleted_at IS NULL
      LEFT JOIN parties p
        ON p.id = le.party_id
       AND p.tenant_id =
           le.tenant_id
      WHERE le.tenant_id = ?
        AND le.finance_tenant_id = ?
        AND le.organization_id = ?
        AND le.posting_request_id = ?
        AND le.deleted_at IS NULL
      ORDER BY
        CASE
          WHEN le.debit > 0 THEN 1
          ELSE 2
        END,
        a.account_code,
        le.created_at,
        le.id
      `,
      [
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.postingRequestId,
      ],
    );

    return rows.map((row, index) => ({
      sequence: index + 1,
      account: {
        code: row.account_code,
        name: row.account_name,
        type: row.account_type,
      },
      party:
        row.party_name
          ? {
              code:
                row.party_code,
              name:
                row.party_name,
              legalName:
                row.party_legal_name,
            }
          : null,
      narration:
        row.narration,
      debit:
        Number(row.debit || 0),
      credit:
        Number(row.credit || 0),
      transactionDate:
        row.transaction_date,
      isReversal:
        Number(
          row.is_reversal || 0,
        ) === 1,
      reversedEntryReference:
        row.reversed_entry_id,
    }));
  }

  private async getLifecycle(
    params: {
      tenantId: string;
      financeTenantId: string;
      organizationId: string;
    },
    sourceId: string,
  ) {
    return this.safeAll(
      `
      SELECT
        ar.action_type AS action,
        ar.status,
        rc.code AS reason_code,
        rc.name AS reason_name,
        ar.remarks,
        COALESCE(
          ar.completed_at,
          ar.started_at
        ) AS performed_at,
        COALESCE(
          completed_user.display_name,
          started_user.display_name,
          ar.completed_by,
          ar.started_by
        ) AS performed_by
      FROM finance_transaction_action_registry ar
      LEFT JOIN finance_reason_codes rc
        ON rc.id =
           ar.reason_code_id
      LEFT JOIN users completed_user
        ON completed_user.id =
           ar.completed_by
      LEFT JOIN users started_user
        ON started_user.id =
           ar.started_by
      WHERE ar.finance_tenant_id = ?
        AND ar.organization_id = ?
        AND ar.document_id = ?
      ORDER BY performed_at ASC
      `,
      [
        params.financeTenantId,
        params.organizationId,
        sourceId,
      ],
    );
  }

  private async resolveRow(
    row: RawRow,
    params: {
      tenantId: string;
      financeTenantId: string;
      organizationId: string;
    },
  ): Promise<RawRow> {
    const resolved: RawRow = {
      ...row,
    };

    for (
      const [key, value]
      of Object.entries(row)
    ) {
      if (
        value === null ||
        value === undefined ||
        value === ""
      ) {
        continue;
      }

      const stringValue =
        String(value);

      if (
        key.endsWith(
          "_account_id",
        ) ||
        key === "account_id"
      ) {
        resolved[
          key.replace(/_id$/, "")
        ] =
          await this.resolveAccount(
            params,
            stringValue,
          );
        continue;
      }

      if (
        key.endsWith(
          "_party_id",
        ) ||
        [
          "party_id",
          "customer_id",
          "vendor_id",
          "supplier_id",
          "payer_party_id",
          "payee_party_id",
        ].includes(key)
      ) {
        resolved[
          key.replace(/_id$/, "")
        ] =
          await this.resolveParty(
            params,
            stringValue,
          );
        continue;
      }

      if (
        key ===
        "financial_year_id"
      ) {
        resolved.financial_year =
          await this.resolveFinancialYear(
            params,
            stringValue,
          );
        continue;
      }

      if (
        key ===
        "accounting_period_id"
      ) {
        resolved.accounting_period =
          await this.resolvePeriod(
            params,
            stringValue,
          );
        continue;
      }

      if (
        key === "cost_center_id"
      ) {
        resolved.cost_center =
          await this.resolveNamedReference(
            "finance_cost_centers",
            params,
            stringValue,
          );
        continue;
      }

      if (
        key === "project_id"
      ) {
        resolved.project =
          await this.resolveNamedReference(
            "finance_projects",
            params,
            stringValue,
          );
        continue;
      }

      if (
        key === "tax_profile_id"
      ) {
        resolved.tax_profile =
          await this.resolveNamedReference(
            "finance_tax_profiles",
            params,
            stringValue,
          );
        continue;
      }

      if (
        key.endsWith("_by")
      ) {
        resolved[
          key.replace(/_by$/, "_user")
        ] =
          await this.resolveUser(
            stringValue,
          );
      }
    }

    return resolved;
  }

  private async resolveAccount(
    params: {
      financeTenantId: string;
      organizationId: string;
    },
    id: string,
  ) {
    return (
      await this.safeFirst(
        `
        SELECT
          account_code AS code,
          account_name AS name,
          account_type AS type
        FROM finance_accounts
        WHERE finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
          AND deleted_at IS NULL
        LIMIT 1
        `,
        [
          params.financeTenantId,
          params.organizationId,
          id,
        ],
      )
    ) || {
      name:
        "Unresolved account",
      reference: id,
    };
  }

  private async resolveParty(
    params: {
      tenantId: string;
    },
    id: string,
  ) {
    return (
      await this.safeFirst(
        `
        SELECT
          party_code AS code,
          display_name AS name,
          legal_name AS legalName,
          party_kind AS type
        FROM parties
        WHERE tenant_id = ?
          AND id = ?
        LIMIT 1
        `,
        [
          params.tenantId,
          id,
        ],
      )
    ) || {
      name:
        "Unresolved party",
      reference: id,
    };
  }

  private async resolveFinancialYear(
    params: {
      financeTenantId: string;
      organizationId: string;
    },
    id: string,
  ) {
    return (
      await this.safeFirst(
        `
        SELECT
          year_code AS code,
          name,
          start_date AS startDate,
          end_date AS endDate,
          status
        FROM finance_financial_years
        WHERE finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        LIMIT 1
        `,
        [
          params.financeTenantId,
          params.organizationId,
          id,
        ],
      )
    ) || {
      name:
        "Unresolved financial year",
      reference: id,
    };
  }

  private async resolvePeriod(
    params: {
      financeTenantId: string;
      organizationId: string;
    },
    id: string,
  ) {
    return (
      await this.safeFirst(
        `
        SELECT
          period_code AS code,
          period_name AS name,
          start_date AS startDate,
          end_date AS endDate,
          status
        FROM finance_accounting_periods
        WHERE finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        LIMIT 1
        `,
        [
          params.financeTenantId,
          params.organizationId,
          id,
        ],
      )
    ) || {
      name:
        "Unresolved accounting period",
      reference: id,
    };
  }

  private async resolveNamedReference(
    table:
      | "finance_cost_centers"
      | "finance_projects"
      | "finance_tax_profiles",
    params: {
      financeTenantId: string;
      organizationId: string;
    },
    id: string,
  ) {
    const row =
      await this.safeFirst(
        `
        SELECT *
        FROM ${table}
        WHERE finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        LIMIT 1
        `,
        [
          params.financeTenantId,
          params.organizationId,
          id,
        ],
      );

    if (!row) {
      return {
        name:
          "Unresolved reference",
        reference: id,
      };
    }

    return {
      code:
        row.code ??
        row.project_code ??
        row.cost_center_code ??
        row.tax_profile_code ??
        null,
      name:
        row.name ??
        row.project_name ??
        row.cost_center_name ??
        row.tax_profile_name ??
        null,
    };
  }

  private async resolveUser(
    id: string,
  ) {
    return (
      await this.safeFirst(
        `
        SELECT
          display_name AS name,
          email
        FROM users
        WHERE id = ?
        LIMIT 1
        `,
        [id],
      )
    ) || {
      name:
        "System or unresolved user",
      reference: id,
    };
  }

  private buildPostingSummary(
    posting: RawRow,
  ) {
    return {
      status:
        posting.status,
      postingDate:
        posting.posting_date,
      reference:
        posting.reference_number,
      narration:
        posting.narration,
      totalDebit:
        Number(
          posting.total_debit || 0,
        ),
      totalCredit:
        Number(
          posting.total_credit || 0,
        ),
      difference:
        Number(
          posting.difference || 0,
        ),
      financialYear:
        posting.financial_year,
      accountingPeriod:
        posting.accounting_period,
      postedAt:
        posting.posted_at,
      postedBy:
        posting.posted_user,
      reversedAt:
        posting.reversed_at,
      reversedBy:
        posting.reversed_user,
      reversalReason:
        posting.reversal_reason,
      failureReason:
        posting.failure_reason,
    };
  }

  private omitTechnical(
    row: RawRow,
  ): RawRow {
    const result: RawRow = {};

    for (
      const [key, value]
      of Object.entries(row)
    ) {
      if (
        key === "id" ||
        key.endsWith("_id") ||
        key.endsWith("_by") ||
        [
          "tenant_id",
          "finance_tenant_id",
          "organization_id",
          "posting_request_id",
        ].includes(key)
      ) {
        continue;
      }

      result[key] = value;
    }

    return result;
  }

  private onlyTechnical(
    row: RawRow,
  ): RawRow {
    const result: RawRow = {};

    for (
      const [key, value]
      of Object.entries(row)
    ) {
      if (
        key === "id" ||
        key.endsWith("_id") ||
        key.endsWith("_by") ||
        [
          "tenant_id",
          "finance_tenant_id",
          "organization_id",
          "posting_request_id",
        ].includes(key)
      ) {
        result[key] = value;
      }
    }

    return result;
  }

  private async safeFirst(
    sql: string,
    bindings: Array<
      string | number | null
    >,
  ): Promise<RawRow | null> {
    try {
      return await this.db
        .prepare(sql)
        .bind(...bindings)
        .first<RawRow>();
    } catch {
      return null;
    }
  }

  private async safeAll(
    sql: string,
    bindings: Array<
      string | number | null
    >,
  ): Promise<RawRow[]> {
    try {
      const result =
        await this.db
          .prepare(sql)
          .bind(...bindings)
          .all<RawRow>();

      return result.results || [];
    } catch {
      return [];
    }
  }
}
