import {
  BaseFinanceRepository,
  type FinanceD1Database,
} from "../../shared/base/BaseFinanceRepository";
import { FinanceId } from "../../shared/ids/FinanceId";
import type {
  ContraTransferMode,
  ContraVoucher,
  ContraVoucherListFilter,
  ContraVoucherListItem,
  ContraVoucherStatus,
  CreateContraVoucherInput,
  UpdateContraVoucherInput,
} from "../entities";

type ContraVoucherRowDb = {
  id: string;
  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;
  financial_year_id: string;
  voucher_number: string | null;
  voucher_date: string;
  reference_number: string | null;
  narration: string | null;
  from_account_id: string;
  to_account_id: string;
  transfer_mode: ContraTransferMode;
  instrument_number: string | null;
  instrument_date: string | null;
  bank_reference_number: string | null;
  status: ContraVoucherStatus;
  amount: number;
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

export class ContraVoucherRepository extends BaseFinanceRepository {
  constructor(db: FinanceD1Database) {
    super(db);
  }

  async create(params: {
    tenantId: string;
    financeTenantId: string;
    userId: string | null;
    voucherNumber: string;
    input: CreateContraVoucherInput;
    now: string;
  }): Promise<ContraVoucher> {
    const id = FinanceId.create("fcv");

    await this.run(
      `
      INSERT INTO finance_contra_vouchers (
        id,
        tenant_id,
        finance_tenant_id,
        organization_id,
        financial_year_id,
        voucher_number,
        voucher_date,
        reference_number,
        narration,
        from_account_id,
        to_account_id,
        transfer_mode,
        instrument_number,
        instrument_date,
        bank_reference_number,
        status,
        amount,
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
        ?,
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
        params.voucherNumber,
        params.input.voucherDate,
        params.input.referenceNumber ?? null,
        params.input.narration ?? null,
        params.input.fromAccountId,
        params.input.toAccountId,
        params.input.transferMode,
        params.input.instrumentNumber ?? null,
        params.input.instrumentDate ?? null,
        params.input.bankReferenceNumber ?? null,
        Number(params.input.amount),
        params.now,
        params.userId,
        params.now,
        params.userId,
      ],
    );

    return this.getById({
      financeTenantId: params.financeTenantId,
      organizationId: params.input.organizationId,
      id,
    });
  }

  async update(params: {
    tenantId:string;
    financeTenantId: string;
    organizationId: string;
    id: string;
    input: UpdateContraVoucherInput;
    userId: string | null;
    now: string;
  }): Promise<ContraVoucher> {
    const current = await this.getById({
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
    });

    this.ensure(
      current.status === "DRAFT",
      "Only draft contra vouchers can be updated.",
    );

    await this.run(
      `
      UPDATE finance_contra_vouchers
      SET
        financial_year_id = COALESCE(?, financial_year_id),
        voucher_date = COALESCE(?, voucher_date),
        reference_number = ?,
        narration = ?,
        from_account_id = COALESCE(?, from_account_id),
        to_account_id = COALESCE(?, to_account_id),
        transfer_mode = COALESCE(?, transfer_mode),
        instrument_number = ?,
        instrument_date = ?,
        bank_reference_number = ?,
        amount = COALESCE(?, amount),
        updated_at = ?,
        updated_by = ?
      WHERE finance_tenant_id=?
AND organization_id=?
AND tenant_id=?
AND id=?
      `,
      [
        params.input.financialYearId ?? null,
        params.input.voucherDate ?? null,
        params.input.referenceNumber ?? current.referenceNumber,
        params.input.narration ?? current.narration,
        params.input.fromAccountId ?? null,
        params.input.toAccountId ?? null,
        params.input.transferMode ?? null,
        params.input.instrumentNumber ?? current.instrumentNumber,
        params.input.instrumentDate ?? current.instrumentDate,
        params.input.bankReferenceNumber ?? current.bankReferenceNumber,
        params.input.amount ?? null,
        params.now,
        params.userId,
        params.financeTenantId,
        params.organizationId,
        params.tenantId,
        params.id,
      ],
    );

    return this.getById({
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
    });
  }

  async markValidated(params: {
    tenantId:string;
    financeTenantId: string;
    organizationId: string;
    id: string;
    userId: string | null;
    now: string;
  }): Promise<ContraVoucher> {
    await this.run(
      `
      UPDATE finance_contra_vouchers
      SET
        status = 'VALIDATED',
        updated_at = ?,
        updated_by = ?
      WHERE finance_tenant_id=?
AND organization_id=?
AND tenant_id=?
AND id=?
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
    tenantId:string;
    financeTenantId: string;
    organizationId: string;
    id: string;
    postingRequestId: string;
    userId: string | null;
    now: string;
  }): Promise<ContraVoucher> {
    await this.run(
      `
      UPDATE finance_contra_vouchers
      SET
        status = 'POSTED',
        posting_request_id = ?,
        posted_at = ?,
        posted_by = ?,
        updated_at = ?,
        updated_by = ?
      WHERE finance_tenant_id=?
AND organization_id=?
AND tenant_id=?
AND id=?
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
    tenantId:string;
    financeTenantId: string;
    organizationId: string;
    id: string;
    reason: string;
    userId: string | null;
    now: string;
  }): Promise<ContraVoucher> {
    await this.run(
      `
      UPDATE finance_contra_vouchers
      SET
        status = 'CANCELLED',
        cancelled_at = ?,
        cancelled_by = ?,
        cancellation_reason = ?,
        updated_at = ?,
        updated_by = ?
      WHERE finance_tenant_id=?
AND organization_id=?
AND tenant_id=?
AND id=?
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
  }): Promise<ContraVoucher> {
    const row = await this.first<ContraVoucherRowDb>(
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
        from_account_id,
        to_account_id,
        transfer_mode,
        instrument_number,
        instrument_date,
        bank_reference_number,
        status,
        amount,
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
      FROM finance_contra_vouchers
      WHERE finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      LIMIT 1
      `,
      [params.financeTenantId, params.organizationId, params.id],
    );

    return this.mapRow(
      this.ensureFound(row, "Contra voucher not found."),
    );
  }

  async list(params: {
    financeTenantId: string;
    organizationId: string;
    filters: ContraVoucherListFilter;
  }): Promise<ContraVoucherListItem[]> {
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

    if (params.filters.transferMode) {
      where.push("transfer_mode = ?");
      bindings.push(params.filters.transferMode);
    }

    if (params.filters.fromAccountId) {
      where.push("from_account_id = ?");
      bindings.push(params.filters.fromAccountId);
    }

    if (params.filters.toAccountId) {
      where.push("to_account_id = ?");
      bindings.push(params.filters.toAccountId);
    }

    if (params.filters.fromDate) {
      where.push("voucher_date >= ?");
      bindings.push(params.filters.fromDate);
    }

    if (params.filters.toDate) {
      where.push("voucher_date <= ?");
      bindings.push(params.filters.toDate);
    }

    const rows = await this.all<ContraVoucherRowDb>(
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
        from_account_id,
        to_account_id,
        transfer_mode,
        instrument_number,
        instrument_date,
        bank_reference_number,
        status,
        amount,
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
      FROM finance_contra_vouchers
      WHERE ${where.join(" AND ")}
      ORDER BY voucher_date DESC, created_at DESC
      `,
      bindings,
    );

    return rows.map((row) => ({
      id: row.id,
      voucherNumber: row.voucher_number,
      voucherDate: row.voucher_date,
      transferMode: row.transfer_mode,
      fromAccountId: row.from_account_id,
      toAccountId: row.to_account_id,
      amount: Number(row.amount || 0),
      status: row.status,
    }));
  }

  private mapRow(row: ContraVoucherRowDb): ContraVoucher {
    return {
      id: row.id,
      tenantId: row.tenant_id,
      financeTenantId: row.finance_tenant_id,
      organizationId: row.organization_id,
      financialYearId: row.financial_year_id,
      voucherNumber: row.voucher_number,
      voucherDate: row.voucher_date,
      referenceNumber: row.reference_number,
      narration: row.narration,
      fromAccountId: row.from_account_id,
      toAccountId: row.to_account_id,
      transferMode: row.transfer_mode,
      instrumentNumber: row.instrument_number,
      instrumentDate: row.instrument_date,
      bankReferenceNumber: row.bank_reference_number,
      status: row.status,
      amount: Number(row.amount || 0),
      postingRequestId: row.posting_request_id,
      postedAt: row.posted_at,
      postedBy: row.posted_by,
      cancelledAt: row.cancelled_at,
      cancelledBy: row.cancelled_by,
      cancellationReason: row.cancellation_reason,
      createdAt: row.created_at,
      createdBy: row.created_by,
      updatedAt: row.updated_at,
      updatedBy: row.updated_by,
    };
  }
}