import {
  BaseFinanceRepository,
  type FinanceD1Database,
} from "../../shared/base/BaseFinanceRepository";
import { FinanceId } from "../../shared/ids/FinanceId";
import type {
  CreateReceiptVoucherInput,
  CreateReceiptVoucherLineInput,
  ReceiptMode,
  ReceiptVoucher,
  ReceiptVoucherLine,
  ReceiptVoucherListFilter,
  ReceiptVoucherListItem,
  ReceiptVoucherStatus,
  UpdateReceiptVoucherInput,
} from "../entities";

type ReceiptVoucherRowDb = {
  id: string;
  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;
  financial_year_id: string;
  voucher_number: string | null;
  voucher_date: string;
  reference_number: string | null;
  narration: string | null;
  receipt_mode: ReceiptMode;
  receipt_account_id: string;
  payer_party_id: string | null;
  instrument_number: string | null;
  instrument_date: string | null;
  bank_reference_number: string | null;
  status: ReceiptVoucherStatus;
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

type ReceiptVoucherLineRowDb = {
  id: string;
  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;
  receipt_voucher_id: string;
  line_number: number;
  income_account_id: string;
  amount: number;
  narration: string | null;
  party_id: string | null;
  cost_center_id: string | null;
  project_id: string | null;
  created_at: string;
  created_by: string | null;
};

export class ReceiptVoucherRepository extends BaseFinanceRepository {
  constructor(db: FinanceD1Database) {
    super(db);
  }

  async create(params: {
    tenantId: string;
    financeTenantId: string;
    userId: string | null;
    input: CreateReceiptVoucherInput;
    totalAmount: number;
    now: string;
  }): Promise<ReceiptVoucher> {
    const id = FinanceId.create("frv");

    await this.run(
      `
      INSERT INTO finance_receipt_vouchers (
        id,
        tenant_id,
        finance_tenant_id,
        organization_id,
        financial_year_id,
        voucher_number,
        voucher_date,
        reference_number,
        narration,
        receipt_mode,
        receipt_account_id,
        payer_party_id,
        instrument_number,
        instrument_date,
        bank_reference_number,
        status,
        total_amount,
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
      )
      VALUES (
        ?, ?, ?, ?, ?,
        NULL,
        ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?,
        'DRAFT',
        ?,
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
        params.input.voucherDate,
        params.input.referenceNumber ?? null,
        params.input.narration ?? null,
        params.input.receiptMode,
        params.input.receiptAccountId,
        params.input.payerPartyId ?? null,
        params.input.instrumentNumber ?? null,
        params.input.instrumentDate ?? null,
        params.input.bankReferenceNumber ?? null,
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
      receiptVoucherId: id,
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
    input: UpdateReceiptVoucherInput;
    totalAmount: number | null;
    userId: string | null;
    now: string;
  }): Promise<ReceiptVoucher> {
    const current = await this.getHeaderById({
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
    });

    this.ensure(
      current.status === "DRAFT",
      "Only draft receipt vouchers can be updated.",
    );

    await this.run(
      `
      UPDATE finance_receipt_vouchers
      SET
        financial_year_id = COALESCE(?, financial_year_id),
        voucher_date = COALESCE(?, voucher_date),
        reference_number = ?,
        narration = ?,
        receipt_mode = COALESCE(?, receipt_mode),
        receipt_account_id = COALESCE(?, receipt_account_id),
        payer_party_id = ?,
        instrument_number = ?,
        instrument_date = ?,
        bank_reference_number = ?,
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
        params.input.voucherDate ?? null,
        params.input.referenceNumber ?? current.referenceNumber,
        params.input.narration ?? current.narration,
        params.input.receiptMode ?? null,
        params.input.receiptAccountId ?? null,
        params.input.payerPartyId ?? current.payerPartyId,
        params.input.instrumentNumber ?? current.instrumentNumber,
        params.input.instrumentDate ?? current.instrumentDate,
        params.input.bankReferenceNumber ?? current.bankReferenceNumber,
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
        receiptVoucherId: params.id,
      });

      await this.replaceLines({
        tenantId: params.tenantId,
        financeTenantId: params.financeTenantId,
        organizationId: params.organizationId,
        receiptVoucherId: params.id,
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
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
    userId: string | null;
    now: string;
  }): Promise<ReceiptVoucher> {
    await this.run(
      `
      UPDATE finance_receipt_vouchers
      SET
        status = 'VALIDATED',
        updated_at = ?,
        updated_by = ?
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
  }): Promise<ReceiptVoucher> {
    await this.run(
      `
      UPDATE finance_receipt_vouchers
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
    tenantId: string,
    financeTenantId: string;
    organizationId: string;
    id: string;
    reason: string;
    userId: string | null;
    now: string;
  }): Promise<ReceiptVoucher> {
    await this.run(
      `
      UPDATE finance_receipt_vouchers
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
    financeTenantId: string;
    organizationId: string;
    id: string;
  }): Promise<ReceiptVoucher> {
    const header = await this.getHeaderById(params);

    const lines = await this.all<ReceiptVoucherLineRowDb>(
      `
      SELECT
        id,
        tenant_id,
        finance_tenant_id,
        organization_id,
        receipt_voucher_id,
        line_number,
        income_account_id,
        amount,
        narration,
        party_id,
        cost_center_id,
        project_id,
        created_at,
        created_by
      FROM finance_receipt_voucher_lines
      WHERE finance_tenant_id = ?
        AND organization_id = ?
        AND receipt_voucher_id = ?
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
    filters: ReceiptVoucherListFilter;
  }): Promise<ReceiptVoucherListItem[]> {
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

    if (params.filters.receiptMode) {
      where.push("receipt_mode = ?");
      bindings.push(params.filters.receiptMode);
    }

    if (params.filters.payerPartyId) {
      where.push("payer_party_id = ?");
      bindings.push(params.filters.payerPartyId);
    }

    if (params.filters.fromDate) {
      where.push("voucher_date >= ?");
      bindings.push(params.filters.fromDate);
    }

    if (params.filters.toDate) {
      where.push("voucher_date <= ?");
      bindings.push(params.filters.toDate);
    }

    const rows = await this.all<ReceiptVoucherRowDb>(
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
        receipt_mode,
        receipt_account_id,
        payer_party_id,
        instrument_number,
        instrument_date,
        bank_reference_number,
        status,
        total_amount,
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
      FROM finance_receipt_vouchers
      WHERE ${where.join(" AND ")}
      ORDER BY voucher_date DESC, created_at DESC
      `,
      bindings,
    );

    return rows.map((row) => ({
      id: row.id,
      voucherNumber: row.voucher_number,
      voucherDate: row.voucher_date,
      receiptMode: row.receipt_mode,
      totalAmount: Number(row.total_amount || 0),
      status: row.status,
    }));
  }

  private async getHeaderById(params: {
    financeTenantId: string;
    organizationId: string;
    id: string;
  }): Promise<Omit<ReceiptVoucher, "lines">> {
    const row = await this.first<ReceiptVoucherRowDb>(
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
        receipt_mode,
        receipt_account_id,
        payer_party_id,
        instrument_number,
        instrument_date,
        bank_reference_number,
        status,
        total_amount,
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
      FROM finance_receipt_vouchers
      WHERE finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      LIMIT 1
      `,
      [params.financeTenantId, params.organizationId, params.id],
    );

    const found = this.ensureFound(row, "Receipt voucher not found.");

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
      receiptMode: found.receipt_mode,
      receiptAccountId: found.receipt_account_id,
      payerPartyId: found.payer_party_id,
      instrumentNumber: found.instrument_number,
      instrumentDate: found.instrument_date,
      bankReferenceNumber: found.bank_reference_number,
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
    receiptVoucherId: string;
    lines: CreateReceiptVoucherLineInput[];
    userId: string | null;
    now: string;
  }): Promise<void> {
    let lineNumber = 1;

    for (const line of params.lines) {
      await this.run(
        `
        INSERT INTO finance_receipt_voucher_lines (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          receipt_voucher_id,
          line_number,
          income_account_id,
          amount,
          narration,
          party_id,
          cost_center_id,
          project_id,
          created_at,
          created_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          FinanceId.create("frvl"),
          params.tenantId,
          params.financeTenantId,
          params.organizationId,
          params.receiptVoucherId,
          lineNumber,
          line.incomeAccountId,
          Number(line.amount),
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
    receiptVoucherId: string;
  }): Promise<void> {
    await this.run(
      `
      DELETE FROM finance_receipt_voucher_lines
      WHERE finance_tenant_id = ?
        AND organization_id = ?
        AND receipt_voucher_id = ?
      `,
      [
        params.financeTenantId,
        params.organizationId,
        params.receiptVoucherId,
      ],
    );
  }

  private mapLine(row: ReceiptVoucherLineRowDb): ReceiptVoucherLine {
    return {
      id: row.id,
      tenantId: row.tenant_id,
      financeTenantId: row.finance_tenant_id,
      organizationId: row.organization_id,
      receiptVoucherId: row.receipt_voucher_id,
      lineNumber: Number(row.line_number || 0),
      incomeAccountId: row.income_account_id,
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