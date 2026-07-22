import {
  BaseFinanceRepository,
  type FinanceD1Database,
} from "../../shared/base/BaseFinanceRepository";
import { FinanceId } from "../../shared/ids/FinanceId";
import type {
  CreateJournalVoucherInput,
  JournalVoucher,
  JournalVoucherLine,
  JournalVoucherLineInput,
  JournalVoucherListFilter,
  JournalVoucherListItem,
  JournalVoucherStatus,
  UpdateJournalVoucherInput,
} from "../entities";

type JournalVoucherRowDb = {
  id: string;
  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;
  financial_year_id: string;
  voucher_number: string | null;
  voucher_date: string;
  reference_number: string | null;
  narration: string | null;
  status: JournalVoucherStatus;
  total_debit: number;
  total_credit: number;
  difference: number;
  posting_request_id: string | null;
  posted_at: string | null;
  posted_by: string | null;
  cancelled_at: string | null;
  cancelled_by: string | null;
  cancellation_reason: string | null;
  reversed_at: string | null;
  reversed_by: string | null;
  reversal_reason: string | null;
  version: number;
  created_at: string;
  created_by: string | null;
  updated_at: string;
  updated_by: string | null;
};

type JournalVoucherLineRowDb = {
  id: string;
  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;
  journal_voucher_id: string;
  line_number: number;
  account_id: string;
  line_type: "DEBIT" | "CREDIT";
  debit: number;
  credit: number;
  amount: number;
  narration: string | null;
  party_id: string | null;
  cost_center_id: string | null;
  project_id: string | null;
  created_at: string;
  created_by: string | null;
};

export class JournalVoucherRepository extends BaseFinanceRepository {
  constructor(db: FinanceD1Database) {
    super(db);
  }

  async create(params: {
    tenantId: string;
    financeTenantId: string;
    userId: string | null;
    voucherNumber: string;
    input: CreateJournalVoucherInput;
    totals: {
      totalDebit: number;
      totalCredit: number;
      difference: number;
    };
    now: string;
  }): Promise<JournalVoucher> {
    const id = FinanceId.create("fj");

    await this.run(
      `
      INSERT INTO finance_journal_vouchers (
        id,
        tenant_id,
        finance_tenant_id,
        organization_id,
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
        reversed_at,
        reversed_by,
        reversal_reason,
        version,
        created_at,
        created_by,
        updated_at,
        updated_by
      )
      VALUES (
        ?, ?, ?, ?, ?,
        ?,
        ?, ?, ?,
        'DRAFT',
        ?, ?, ?,
        NULL,
        NULL, NULL,
        NULL, NULL, NULL,
        ?, ?,
        ?, ?
      )
      `,
      [
        id,
        params.tenantId,
        params.financeTenantId,
        params.input.organizationId,
        params.input.financialYearId,
        params.voucherNumber,
        params.input.voucherDate,
        params.input.referenceNumber ?? null,
        params.input.narration ?? null,
        params.totals.totalDebit,
        params.totals.totalCredit,
        params.totals.difference,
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
      journalVoucherId: id,
      lines: params.input.lines,
      userId: params.userId,
      now: params.now,
    });

    return this.getById({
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
    input: UpdateJournalVoucherInput;
    totals: {
      totalDebit: number;
      totalCredit: number;
      difference: number;
    } | null;
    userId: string | null;
    now: string;
  }): Promise<JournalVoucher> {
    const current = await this.getHeaderById({
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
    });

    this.ensure(
      current.status === "DRAFT",
      "Only draft journal vouchers can be updated.",
    );

    if (
      params.input.expectedVersion !== undefined &&
      params.input.expectedVersion !== current.version
    ) {
      throw new Error(
        "Journal voucher was modified by another request. Reload and try again.",
      );
    }

    await this.run(
      `
      UPDATE finance_journal_vouchers
      SET
        voucher_date = COALESCE(?, voucher_date),
        reference_number = ?,
        narration = ?,
        total_debit = COALESCE(?, total_debit),
        total_credit = COALESCE(?, total_credit),
        difference = COALESCE(?, difference),
        updated_at = ?,
        updated_by = ?,
        version = version + 1
      WHERE finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      `,
      [
        params.input.voucherDate ?? null,
        params.input.referenceNumber ?? current.referenceNumber,
        params.input.narration ?? current.narration,
        params.totals?.totalDebit ?? null,
        params.totals?.totalCredit ?? null,
        params.totals?.difference ?? null,
        params.now,
        params.userId,
        params.financeTenantId,
        params.organizationId,
        params.id,
      ],
    );

    if (params.input.lines) {
      await this.deleteLines({
        financeTenantId: params.financeTenantId,
        organizationId: params.organizationId,
        journalVoucherId: params.id,
      });

      await this.replaceLines({
        tenantId: params.tenantId,
        financeTenantId: params.financeTenantId,
        organizationId: params.organizationId,
        journalVoucherId: params.id,
        lines: params.input.lines,
        userId: params.userId,
        now: params.now,
      });
    }

    return this.getById({
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
    });
  }

  async markValidated(params: {
    financeTenantId: string;
    organizationId: string;
    id: string;
    userId: string | null;
    now: string;
  }): Promise<JournalVoucher> {
    await this.run(
      `
      UPDATE finance_journal_vouchers
      SET
        status = 'VALIDATED',
        updated_at = ?,
        updated_by = ?,
        version = version + 1
      WHERE finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
        AND status = 'DRAFT'
              `,
      [
        params.now,
        params.userId,
        params.financeTenantId,
        params.organizationId,
        params.id,
      ],
    );

    return this.getById(params);
  }

  async markPosted(params: {
    financeTenantId: string;
    organizationId: string;
    id: string;
    postingRequestId: string;
    userId: string | null;
    now: string;
  }): Promise<JournalVoucher> {
    await this.run(
      `
      UPDATE finance_journal_vouchers
      SET
        status = 'POSTED',
        posting_request_id = ?,
        posted_at = ?,
        posted_by = ?,
        updated_at = ?,
        updated_by = ?,
        version = version + 1
      WHERE finance_tenant_id = ?
        AND organization_id = ?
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
        params.id,
      ],
    );

    return this.getById(params);
  }

  async cancel(params: {
    financeTenantId: string;
    organizationId: string;
    id: string;
    reason: string;
    userId: string | null;
    now: string;
  }): Promise<JournalVoucher> {
    await this.run(
      `
      UPDATE finance_journal_vouchers
      SET
        status = 'CANCELLED',
        cancelled_at = ?,
        cancelled_by = ?,
        cancellation_reason = ?,
        updated_at = ?,
        updated_by = ?,
        version = version + 1
      WHERE finance_tenant_id = ?
        AND organization_id = ?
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
        params.id,
      ],
    );

    return this.getById(params);
  }

  async markReversed(params: {
    financeTenantId: string;
    organizationId: string;
    id: string;
    reason: string;
    userId: string | null;
    now: string;
  }): Promise<JournalVoucher> {
    await this.run(
      `
      UPDATE finance_journal_vouchers
      SET
        status = 'REVERSED',
        reversed_at = ?,
        reversed_by = ?,
        reversal_reason = ?,
        updated_at = ?,
        updated_by = ?,
        version = version + 1
      WHERE finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
        AND status = 'POSTED'
      `,
      [
        params.now,
        params.userId,
        params.reason,
        params.now,
        params.userId,
        params.financeTenantId,
        params.organizationId,
        params.id,
      ],
    );

    return this.getById(params);
  }

  async getById(params: {
    financeTenantId: string;
    organizationId: string;
    id: string;
  }): Promise<JournalVoucher> {
    const header = await this.getHeaderById(params);

    const lines = await this.all<JournalVoucherLineRowDb>(
      `
      SELECT
        id,
        tenant_id,
        finance_tenant_id,
        organization_id,
        journal_voucher_id,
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
      WHERE finance_tenant_id = ?
        AND organization_id = ?
        AND journal_voucher_id = ?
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
    filters: JournalVoucherListFilter;
  }): Promise<JournalVoucherListItem[]> {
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

    if (params.filters.fromDate) {
      where.push("voucher_date >= ?");
      bindings.push(params.filters.fromDate);
    }

    if (params.filters.toDate) {
      where.push("voucher_date <= ?");
      bindings.push(params.filters.toDate);
    }

    const rows = await this.all<JournalVoucherRowDb>(
      `
      SELECT
        id,
        tenant_id,
        finance_tenant_id,
        organization_id,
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
        reversed_at,
        reversed_by,
        reversal_reason,
        version,
        created_at,
        created_by,
        updated_at,
        updated_by
      FROM finance_journal_vouchers
      WHERE ${where.join(" AND ")}
      ORDER BY voucher_date DESC, created_at DESC
      `,
      bindings,
    );

    return rows.map((row) => ({
      id: row.id,
      organizationId: row.organization_id,
      financialYearId: row.financial_year_id,
      voucherNumber: row.voucher_number,
      voucherDate: row.voucher_date,
      referenceNumber: row.reference_number,
      narration: row.narration,
      status: row.status,
      totalDebit: Number(row.total_debit || 0),
      totalCredit: Number(row.total_credit || 0),
      difference: Number(row.difference || 0),
      postingRequestId: row.posting_request_id,
      reversedAt: row.reversed_at,
      reversalReason: row.reversal_reason,
      version: Number(row.version || 1),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  private async getHeaderById(params: {
    financeTenantId: string;
    organizationId: string;
    id: string;
  }): Promise<Omit<JournalVoucher, "lines">> {
    const row = await this.first<JournalVoucherRowDb>(
      `
      SELECT
        id,
        tenant_id,
        finance_tenant_id,
        organization_id,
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
        reversed_at,
        reversed_by,
        reversal_reason,
        version,
        created_at,
        created_by,
        updated_at,
        updated_by
      FROM finance_journal_vouchers
      WHERE finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      LIMIT 1
      `,
      [params.financeTenantId, params.organizationId, params.id],
    );

    const found = this.ensureFound(row, "Journal voucher not found.");

    return {
      id: found.id,
      tenantId: found.tenant_id,
      financeTenantId: found.finance_tenant_id,
      organizationId: found.organization_id,
      financialYearId: found.financial_year_id,
      voucherNumber: found.voucher_number,
      voucherDate: found.voucher_date,
      referenceNumber: found.reference_number,
      narration: found.narration,
      status: found.status,
      totalDebit: Number(found.total_debit || 0),
      totalCredit: Number(found.total_credit || 0),
      difference: Number(found.difference || 0),
      postingRequestId: found.posting_request_id,
      postedAt: found.posted_at,
      postedBy: found.posted_by,
      cancelledAt: found.cancelled_at,
      cancelledBy: found.cancelled_by,
      cancellationReason: found.cancellation_reason,
      reversedAt: found.reversed_at,
      reversedBy: found.reversed_by,
      reversalReason: found.reversal_reason,
      version: Number(found.version || 1),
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
    journalVoucherId: string;
    lines: JournalVoucherLineInput[];
    userId: string | null;
    now: string;
  }): Promise<void> {
    let lineNumber = 1;

    for (const line of params.lines) {
      const amount = Number(line.amount);
      const debit = line.lineType === "DEBIT" ? amount : 0;
      const credit = line.lineType === "CREDIT" ? amount : 0;

      await this.run(
        `
        INSERT INTO finance_journal_voucher_lines (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          journal_voucher_id,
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
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          FinanceId.create("fpl"),
          params.tenantId,
          params.financeTenantId,
          params.organizationId,
          params.journalVoucherId,
          lineNumber,
          line.accountId,
          line.lineType,
          debit,
          credit,
          amount,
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
    journalVoucherId: string;
  }): Promise<void> {
    await this.run(
      `
      DELETE FROM finance_journal_voucher_lines
      WHERE finance_tenant_id = ?
        AND organization_id = ?
        AND journal_voucher_id = ?
      `,
      [
        params.financeTenantId,
        params.organizationId,
        params.journalVoucherId,
      ],
    );
  }

  private mapLine(row: JournalVoucherLineRowDb): JournalVoucherLine {
    return {
      id: row.id,
      tenantId: row.tenant_id,
      financeTenantId: row.finance_tenant_id,
      organizationId: row.organization_id,
      journalVoucherId: row.journal_voucher_id,
      lineNumber: Number(row.line_number || 0),
      accountId: row.account_id,
      lineType: row.line_type,
      debit: Number(row.debit || 0),
      credit: Number(row.credit || 0),
      amount: Number(row.amount || 0),
      narration: row.narration,
      partyId: row.party_id,
      costCenterId: row.cost_center_id,
      projectId: row.project_id,
      createdAt: row.created_at,
      createdBy: row.created_by,
    };
  }
}