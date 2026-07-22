import {
  BaseFinanceRepository,
  type FinanceD1Database,
} from "../../shared/base/BaseFinanceRepository";
import { FinanceId } from "../../shared/ids/FinanceId";
import type {
  CreateDebitNoteInput,
  CreateDebitNoteLineInput,
  DebitNote,
  DebitNoteLine,
  DebitNoteListFilter,
  DebitNoteListItem,
  DebitNoteStatus,
  UpdateDebitNoteInput,
} from "../entities";

type DebitNoteRowDb = {
  id: string;
  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;
  financial_year_id: string;
  debit_note_number: string | null;
  debit_note_date: string;
  reference_number: string | null;
  narration: string | null;
  party_id: string | null;
  debit_account_id: string;
  status: DebitNoteStatus;
  total_amount: number;
  posting_request_id: string | null;
  posted_at: string | null;
  posted_by: string | null;
  cancelled_at: string | null;
  cancelled_by: string | null;
  cancellation_reason: string | null;
  created_at: string;
  created_by: string | null;
  updated_at: string | null;
  updated_by: string | null;
};

type DebitNoteLineRowDb = {
  id: string;
  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;
  debit_note_id: string;
  line_number: number;
  credit_account_id: string;
  amount: number;
  tax_profile_id: string | null;
  tax_amount: number;
  gross_amount: number;
  narration: string | null;
  party_id: string | null;
  cost_center_id: string | null;
  project_id: string | null;
  created_at: string;
  created_by: string | null;
};

export class DebitNoteRepository extends BaseFinanceRepository {
  constructor(db: FinanceD1Database) {
    super(db);
  }

  async create(params: {
    tenantId: string;
    financeTenantId: string;
    userId: string | null;
    input: CreateDebitNoteInput;
    totalAmount: number;
    now: string;
  }): Promise<DebitNote> {
    const id = FinanceId.create("fdn");

    await this.run(
      `
      INSERT INTO finance_debit_notes (
        id, tenant_id, finance_tenant_id, organization_id, financial_year_id,
        debit_note_number, debit_note_date, reference_number, narration,
        party_id, debit_account_id, status, total_amount,
        posting_request_id, posted_at, posted_by,
        cancelled_at, cancelled_by, cancellation_reason,
        created_at, created_by, updated_at, updated_by
      )
      VALUES (
        ?, ?, ?, ?, ?,
        NULL, ?, ?, ?,
        ?, ?, 'DRAFT', ?,
        NULL, NULL, NULL,
        NULL, NULL, NULL,
        ?, ?, ?, ?
      )
      `,
      [
        id,
        params.tenantId,
        params.financeTenantId,
        params.input.organizationId,
        params.input.financialYearId,
        params.input.debitNoteDate,
        params.input.referenceNumber ?? null,
        params.input.narration ?? null,
        params.input.partyId ?? null,
        params.input.debitAccountId,
        params.totalAmount,
        params.now,
        params.userId,
        params.now,
        params.userId,
      ],
    );

    await this.replaceLines({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.input.organizationId,
      debitNoteId: id,
      lines: params.input.lines,
      userId: params.userId,
      now: params.now,
    });

    return this.getById({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.input.organizationId,
      id,
    });
  }

  async update(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
    input: UpdateDebitNoteInput;
    totalAmount: number | null;
    userId: string | null;
    now: string;
  }): Promise<DebitNote> {
    const current = await this.getHeaderById({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
    });

    this.ensure(current.status === "DRAFT", "Only draft debit notes can be updated.");

    await this.run(
      `
      UPDATE finance_debit_notes
      SET
        financial_year_id = COALESCE(?, financial_year_id),
        debit_note_date = COALESCE(?, debit_note_date),
        reference_number = ?,
        narration = ?,
        party_id = ?,
        debit_account_id = COALESCE(?, debit_account_id),
        total_amount = COALESCE(?, total_amount),
        updated_at = ?,
        updated_by = ?
      WHERE finance_tenant_id = ?
  AND organization_id = ?
  AND tenant_id = ?
  AND id = ?
      `,
      [
        params.input.financialYearId ?? null,
        params.input.debitNoteDate ?? null,
        params.input.referenceNumber ?? current.referenceNumber,
        params.input.narration ?? current.narration,
        params.input.partyId ?? current.partyId,
        params.input.debitAccountId ?? null,
        params.totalAmount,
        params.now,
        params.userId,
        params.financeTenantId,
        params.organizationId,
        params.tenantId,
        params.id,
      ],
    );

    if (params.input.lines) {
      await this.deleteLines({
        financeTenantId: params.financeTenantId,
        organizationId: params.organizationId,
        debitNoteId: params.id,
      });

      await this.replaceLines({
        tenantId: params.tenantId,
        financeTenantId: params.financeTenantId,
        organizationId: params.organizationId,
        debitNoteId: params.id,
        lines: params.input.lines,
        userId: params.userId,
        now: params.now,
      });
    }

    return this.getById({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
    });
  }

  async markValidated(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
    userId: string | null;
    now: string;
  }): Promise<DebitNote> {
    await this.run(
      `
      UPDATE finance_debit_notes
      SET status = 'VALIDATED', updated_at = ?, updated_by = ?
      WHERE finance_tenant_id = ?
      AND organization_id = ?
      AND tenant_id = ?
      AND id = ?
        AND status = 'DRAFT'
      `,
      [
        params.now,
        params.userId,
        params.financeTenantId,
        params.organizationId,
        params.tenantId,
        params.id,
      ],
    );

    return this.getById(params);
  }

  async markPosted(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
    postingRequestId: string;
    userId: string | null;
    now: string;
  }): Promise<DebitNote> {
    await this.run(
      `
      UPDATE finance_debit_notes
      SET
        status = 'POSTED',
        posting_request_id = ?,
        posted_at = ?,
        posted_by = ?,
        updated_at = ?,
        updated_by = ?
      WHERE finance_tenant_id = ?
  AND organization_id = ?
  AND tenant_id = ?
  AND id = ?
        AND status IN ('DRAFT', 'VALIDATED')
      `,
      [
        params.postingRequestId,
        params.now,
        params.userId,
        params.now,
        params.userId,
        params.financeTenantId,
        params.organizationId,
        params.tenantId,
        params.id,
      ],
    );

    return this.getById(params);
  }

  async cancel(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
    reason: string;
    userId: string | null;
    now: string;
  }): Promise<DebitNote> {
    await this.run(
      `
      UPDATE finance_debit_notes
      SET
        status = 'CANCELLED',
        cancelled_at = ?,
        cancelled_by = ?,
        cancellation_reason = ?,
        updated_at = ?,
        updated_by = ?
      WHERE finance_tenant_id = ?
  AND organization_id = ?
  AND tenant_id = ?
  AND id = ?
        AND status <> 'CANCELLED'
      `,
      [
        params.now,
        params.userId,
        params.reason,
        params.now,
        params.userId,
        params.financeTenantId,
        params.organizationId,
        params.tenantId,
        params.id,
      ],
    );

    return this.getById(params);
  }

  async getById(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
  }): Promise<DebitNote> {
    const header = await this.getHeaderById(params);

    const lines = await this.all<DebitNoteLineRowDb>(
      `
      SELECT
        id, tenant_id, finance_tenant_id, organization_id,
        debit_note_id, line_number, credit_account_id,
        amount, tax_profile_id, tax_amount, gross_amount,
        narration, party_id, cost_center_id, project_id,
        created_at, created_by
      FROM finance_debit_note_lines
      WHERE finance_tenant_id = ?
        AND organization_id = ?
        AND debit_note_id = ?
      ORDER BY line_number ASC
      `,
      [params.financeTenantId, params.organizationId, params.id],
    );

    return {
      ...header,
      lines: lines.map((line) => this.mapLine(line)),
    };
  }

  async list(params: {
    financeTenantId: string;
    organizationId: string;
    filters: DebitNoteListFilter;
  }): Promise<DebitNoteListItem[]> {
    const where = ["finance_tenant_id = ?", "organization_id = ?"];

    const bindings: Array<string | number | null> = [
      params.financeTenantId,
      params.organizationId,
    ];

    if (params.filters.financialYearId) {
      where.push("financial_year_id = ?");
      bindings.push(params.filters.financialYearId);
    }

    if (params.filters.status) {
      where.push("status = ?");
      bindings.push(params.filters.status);
    }

    if (params.filters.partyId) {
      where.push("party_id = ?");
      bindings.push(params.filters.partyId);
    }

    if (params.filters.debitAccountId) {
      where.push("debit_account_id = ?");
      bindings.push(params.filters.debitAccountId);
    }

    if (params.filters.fromDate) {
      where.push("debit_note_date >= ?");
      bindings.push(params.filters.fromDate);
    }

    if (params.filters.toDate) {
      where.push("debit_note_date <= ?");
      bindings.push(params.filters.toDate);
    }

    const rows = await this.all<DebitNoteRowDb>(
      `
      SELECT
        id, tenant_id, finance_tenant_id, organization_id, financial_year_id,
        debit_note_number, debit_note_date, reference_number, narration,
        party_id, debit_account_id, status, total_amount,
        posting_request_id, posted_at, posted_by,
        cancelled_at, cancelled_by, cancellation_reason,
        created_at, created_by, updated_at, updated_by
      FROM finance_debit_notes
      WHERE ${where.join(" AND ")}
      ORDER BY debit_note_date DESC, created_at DESC
      `,
      bindings,
    );

    return rows.map((row) => ({
      id: row.id,
      debitNoteNumber: row.debit_note_number,
      debitNoteDate: row.debit_note_date,
      partyId: row.party_id,
      debitAccountId: row.debit_account_id,
      totalAmount: Number(row.total_amount || 0),
      status: row.status,
    }));
  }

  private async getHeaderById(params: {
    financeTenantId: string;
    organizationId: string;
    tenantId: string;
    id: string;
  }): Promise<Omit<DebitNote, "lines">> {
    const row = await this.first<DebitNoteRowDb>(
      `
      SELECT
        id, tenant_id, finance_tenant_id, organization_id, financial_year_id,
        debit_note_number, debit_note_date, reference_number, narration,
        party_id, debit_account_id, status, total_amount,
        posting_request_id, posted_at, posted_by,
        cancelled_at, cancelled_by, cancellation_reason,
        created_at, created_by, updated_at, updated_by
      FROM finance_debit_notes
      WHERE finance_tenant_id = ?
  AND organization_id = ?
  AND tenant_id = ?
  AND id = ?
      LIMIT 1
      `,
      [params.financeTenantId, params.organizationId, params.tenantId, params.id],
    );

    const found = this.ensureFound(row, "Debit note not found.");

    return {
      id: found.id,
      tenantId: found.tenant_id,
      financeTenantId: found.finance_tenant_id,
      organizationId: found.organization_id,
      financialYearId: found.financial_year_id,
      debitNoteNumber: found.debit_note_number,
      debitNoteDate: found.debit_note_date,
      referenceNumber: found.reference_number,
      narration: found.narration,
      partyId: found.party_id,
      debitAccountId: found.debit_account_id,
      status: found.status,
      totalAmount: Number(found.total_amount || 0),
      postingRequestId: found.posting_request_id,
      postedAt: found.posted_at,
      postedBy: found.posted_by,
      cancelledAt: found.cancelled_at,
      cancelledBy: found.cancelled_by,
      cancellationReason: found.cancellation_reason,
      createdAt: found.created_at,
      createdBy: found.created_by,
      updatedAt: found.updated_at,
      updatedBy: found.updated_by,
    };
  }

  private async replaceLines(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    debitNoteId: string;
    lines: CreateDebitNoteLineInput[];
    userId: string | null;
    now: string;
  }): Promise<void> {
    let lineNumber = 1;

    for (const line of params.lines) {
      const amount = Number(line.amount);
      const taxAmount = Number(line.taxAmount || 0);
      const grossAmount = Number(line.grossAmount || amount);

      await this.run(
        `
        INSERT INTO finance_debit_note_lines (
          id, tenant_id, finance_tenant_id, organization_id,
          debit_note_id, line_number, credit_account_id,
          amount, tax_profile_id, tax_amount, gross_amount,
          narration, party_id, cost_center_id, project_id,
          created_at, created_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          FinanceId.create("fdnl"),
          params.tenantId,
          params.financeTenantId,
          params.organizationId,
          params.debitNoteId,
          lineNumber,
          line.creditAccountId,
          amount,
          line.taxProfileId ?? null,
          taxAmount,
          grossAmount,
          line.narration ?? null,
          line.partyId ?? null,
          line.costCenterId ?? null,
          line.projectId ?? null,
          params.now,
          params.userId,
        ],
      );

      lineNumber += 1;
    }
  }

  private async deleteLines(params: {
    financeTenantId: string;
    organizationId: string;
    debitNoteId: string;
  }): Promise<void> {
    await this.run(
      `
      DELETE FROM finance_debit_note_lines
      WHERE finance_tenant_id = ?
        AND organization_id = ?
        AND debit_note_id = ?
      `,
      [
        params.financeTenantId,
        params.organizationId,
        params.debitNoteId,
      ],
    );
  }

  private mapLine(row: DebitNoteLineRowDb): DebitNoteLine {
    return {
      id: row.id,
      tenantId: row.tenant_id,
      financeTenantId: row.finance_tenant_id,
      organizationId: row.organization_id,
      debitNoteId: row.debit_note_id,
      lineNumber: Number(row.line_number || 0),
      creditAccountId: row.credit_account_id,
      amount: Number(row.amount || 0),
      taxProfileId: row.tax_profile_id,
      taxAmount: Number(row.tax_amount || 0),
      grossAmount: Number(row.gross_amount || 0),
      narration: row.narration,
      partyId: row.party_id,
      costCenterId: row.cost_center_id,
      projectId: row.project_id,
      createdAt: row.created_at,
      createdBy: row.created_by,
    };
  }
}