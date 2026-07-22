import {
  PostingRepository,
} from "../../posting-engine/repositories/posting.repository";
import {
  PostingService,
} from "../../posting-engine/services/posting.service";

export type CashBankVoucherType =
  | "RECEIPT"
  | "PAYMENT"
  | "CONTRA";

export interface CashBankSettlementContext {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  userId: string | null;
}

export interface CashBankSummary {
  receipts: {
    draftAmount: number;
    postedAmount: number;
    reversedAmount: number;
    count: number;
  };
  payments: {
    draftAmount: number;
    postedAmount: number;
    reversedAmount: number;
    count: number;
  };
  contra: {
    draftAmount: number;
    postedAmount: number;
    reversedAmount: number;
    count: number;
  };
  outstanding: {
    receivable: number;
    payable: number;
    overdueReceivable: number;
    overduePayable: number;
  };
  settlements: {
    activeAmount: number;
    allocatedAmount: number;
    unallocatedAmount: number;
    advanceAmount: number;
  };
}

type AggregateRow = {
  count_value: number | null;
  draft_amount: number | null;
  posted_amount: number | null;
  reversed_amount: number | null;
};

type OutstandingRow = {
  receivable: number | null;
  payable: number | null;
  overdue_receivable: number | null;
  overdue_payable: number | null;
};

type SettlementRow = {
  active_amount: number | null;
  allocated_amount: number | null;
  unallocated_amount: number | null;
  advance_amount: number | null;
};

type VoucherRow = {
  id: string;
  status: string;
  posting_request_id: string | null;
  amount: number;
};

function amount(value: unknown): number {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed)
    ? Math.round(parsed * 100) / 100
    : 0;
}

export class CashBankSettlementV1Service {
  public constructor(
    private readonly db: D1Database,
  ) {}

  public async summary(
    context: CashBankSettlementContext,
  ): Promise<CashBankSummary> {
    const [receipts, payments, contra, outstanding, settlements] =
      await Promise.all([
        this.voucherAggregate(
          context,
          "finance_receipt_vouchers",
          "total_amount",
          "RECEIPT",
        ),
        this.voucherAggregate(
          context,
          "finance_payment_vouchers",
          "total_amount",
          "PAYMENT",
        ),
        this.voucherAggregate(
          context,
          "finance_contra_vouchers",
          "amount",
          "CONTRA",
        ),
        this.outstandingAggregate(context),
        this.settlementAggregate(context),
      ]);

    return {
      receipts,
      payments,
      contra,
      outstanding,
      settlements,
    };
  }

  public async unallocated(
    context: CashBankSettlementContext,
  ): Promise<Array<Record<string, unknown>>> {
    const result = await this.db
      .prepare(
        `
        SELECT
          s.id,
          s.settlement_type AS settlementType,
          s.source_document_type AS sourceDocumentType,
          s.source_document_id AS sourceDocumentId,
          s.party_id AS partyId,
          s.account_id AS accountId,
          s.settlement_date AS settlementDate,
          s.net_settlement_amount AS netSettlementAmount,
          COALESCE(SUM(sm.net_amount), 0) AS allocatedAmount,
          ROUND(
            s.net_settlement_amount -
            COALESCE(SUM(sm.net_amount), 0),
            2
          ) AS unallocatedAmount,
          s.currency_code AS currencyCode,
          s.status
        FROM settlements s
        LEFT JOIN settlement_matches sm
          ON sm.settlement_id = s.id
        WHERE s.tenant_id = ?
          AND s.finance_tenant_id = ?
          AND s.organization_id = ?
          AND s.status = 'ACTIVE'
        GROUP BY s.id
        HAVING ABS(
          s.net_settlement_amount -
          COALESCE(SUM(sm.net_amount), 0)
        ) > 0.004
        ORDER BY s.settlement_date, s.created_at
        `,
      )
      .bind(
        context.tenantId,
        context.financeTenantId,
        context.organizationId,
      )
      .all<Record<string, unknown>>();

    return result.results ?? [];
  }

  public async recentActivity(
    context: CashBankSettlementContext,
    limit = 50,
  ): Promise<Array<Record<string, unknown>>> {
    const safeLimit = Math.max(1, Math.min(200, Math.floor(limit)));
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_cash_bank_activity_v1
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
        ORDER BY activity_date DESC, created_at DESC
        LIMIT ?
        `,
      )
      .bind(
        context.tenantId,
        context.financeTenantId,
        context.organizationId,
        safeLimit,
      )
      .all<Record<string, unknown>>();

    return result.results ?? [];
  }

  public async reverseVoucher(params: {
    context: CashBankSettlementContext;
    voucherType: CashBankVoucherType;
    voucherId: string;
    reason: string;
    idempotencyKey: string;
  }): Promise<Record<string, unknown>> {
    const reason = params.reason.trim();
    const idempotencyKey = params.idempotencyKey.trim();

    if (!reason) {
      throw new Error("Reversal reason is required.");
    }

    if (!idempotencyKey) {
      throw new Error("Idempotency key is required for voucher reversal.");
    }

    const existing = await this.db
      .prepare(
        `
        SELECT id, posting_request_id AS postingRequestId,
               voucher_type AS voucherType, voucher_id AS voucherId,
               reversal_reason AS reversalReason,
               reversed_at AS reversedAt, reversed_by AS reversedBy
        FROM finance_cash_bank_voucher_reversals
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND idempotency_key = ?
        LIMIT 1
        `,
      )
      .bind(
        params.context.tenantId,
        params.context.financeTenantId,
        params.context.organizationId,
        idempotencyKey,
      )
      .first<Record<string, unknown>>();

    if (existing) {
      return {
        reversal: existing,
        idempotentReplay: true,
      };
    }

    const config = this.voucherConfig(params.voucherType);
    const voucher = await this.db
      .prepare(
        `
        SELECT id,
               status,
               posting_request_id,
               ${config.amountColumn} AS amount
        FROM ${config.tableName}
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        LIMIT 1
        `,
      )
      .bind(
        params.context.tenantId,
        params.context.financeTenantId,
        params.context.organizationId,
        params.voucherId,
      )
      .first<VoucherRow>();

    if (!voucher) {
      throw new Error(`${params.voucherType} voucher was not found.`);
    }

    if (voucher.status !== "POSTED" || !voucher.posting_request_id) {
      throw new Error("Only a posted voucher with a posting request can be reversed.");
    }

    const prior = await this.db
      .prepare(
        `
        SELECT id, posting_request_id AS postingRequestId,
               voucher_type AS voucherType, voucher_id AS voucherId,
               reversal_reason AS reversalReason,
               reversed_at AS reversedAt, reversed_by AS reversedBy
        FROM finance_cash_bank_voucher_reversals
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND voucher_type = ?
          AND voucher_id = ?
        LIMIT 1
        `,
      )
      .bind(
        params.context.tenantId,
        params.context.financeTenantId,
        params.context.organizationId,
        params.voucherType,
        params.voucherId,
      )
      .first<Record<string, unknown>>();

    if (prior) {
      return {
        reversal: prior,
        idempotentReplay: true,
      };
    }

    const postingService = new PostingService(
      new PostingRepository(this.db),
    );

    const postingRequest = await postingService.reverseRequest(
      params.context.tenantId,
      params.context.financeTenantId,
      params.context.organizationId,
      voucher.posting_request_id,
      reason,
      params.context.userId,
    );

    const reversalId = `fcbr_${crypto.randomUUID().replaceAll("-", "")}`;
    const now = new Date().toISOString();

    await this.db
      .prepare(
        `
        INSERT INTO finance_cash_bank_voucher_reversals (
          id, tenant_id, finance_tenant_id, organization_id,
          voucher_type, voucher_id, posting_request_id,
          amount, reversal_reason, idempotency_key,
          reversed_at, reversed_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
      )
      .bind(
        reversalId,
        params.context.tenantId,
        params.context.financeTenantId,
        params.context.organizationId,
        params.voucherType,
        params.voucherId,
        voucher.posting_request_id,
        amount(voucher.amount),
        reason,
        idempotencyKey,
        now,
        params.context.userId,
      )
      .run();

    await this.db
      .prepare(
        `
        INSERT INTO ${config.eventTable} (
          id, tenant_id, finance_tenant_id, organization_id,
          ${config.eventForeignKey}, event_type, event_payload,
          created_at, created_by
        ) VALUES (?, ?, ?, ?, ?, 'VOUCHER_REVERSED', ?, ?, ?)
        `,
      )
      .bind(
        `fcbe_${crypto.randomUUID().replaceAll("-", "")}`,
        params.context.tenantId,
        params.context.financeTenantId,
        params.context.organizationId,
        params.voucherId,
        JSON.stringify({
          postingRequestId: voucher.posting_request_id,
          reason,
          reversalId,
        }),
        now,
        params.context.userId,
      )
      .run();

    return {
      reversal: {
        id: reversalId,
        voucherType: params.voucherType,
        voucherId: params.voucherId,
        postingRequestId: voucher.posting_request_id,
        amount: amount(voucher.amount),
        reversalReason: reason,
        reversedAt: now,
        reversedBy: params.context.userId,
      },
      postingRequest,
      idempotentReplay: false,
    };
  }

  private async voucherAggregate(
    context: CashBankSettlementContext,
    tableName: string,
    amountColumn: string,
    voucherType: CashBankVoucherType,
  ) {
    const row = await this.db
      .prepare(
        `
        SELECT
          COUNT(*) AS count_value,
          COALESCE(SUM(CASE WHEN v.status IN ('DRAFT', 'VALIDATED')
                            THEN v.${amountColumn} ELSE 0 END), 0) AS draft_amount,
          COALESCE(SUM(CASE WHEN v.status = 'POSTED' AND r.id IS NULL
                            THEN v.${amountColumn} ELSE 0 END), 0) AS posted_amount,
          COALESCE(SUM(CASE WHEN r.id IS NOT NULL
                            THEN v.${amountColumn} ELSE 0 END), 0) AS reversed_amount
        FROM ${tableName} v
        LEFT JOIN finance_cash_bank_voucher_reversals r
          ON r.voucher_type = ?
         AND r.voucher_id = v.id
         AND r.finance_tenant_id = v.finance_tenant_id
         AND r.organization_id = v.organization_id
        WHERE v.tenant_id = ?
          AND v.finance_tenant_id = ?
          AND v.organization_id = ?
        `,
      )
      .bind(
        voucherType,
        context.tenantId,
        context.financeTenantId,
        context.organizationId,
      )
      .first<AggregateRow>();

    return {
      draftAmount: amount(row?.draft_amount),
      postedAmount: amount(row?.posted_amount),
      reversedAmount: amount(row?.reversed_amount),
      count: Number(row?.count_value ?? 0),
    };
  }

  private async outstandingAggregate(
    context: CashBankSettlementContext,
  ) {
    const today = new Date().toISOString().slice(0, 10);
    const row = await this.db
      .prepare(
        `
        SELECT
          COALESCE(SUM(CASE WHEN obligation_type = 'RECEIVABLE'
                            AND status IN ('OPEN', 'PARTIALLY_SETTLED')
                            THEN outstanding_amount ELSE 0 END), 0) AS receivable,
          COALESCE(SUM(CASE WHEN obligation_type = 'PAYABLE'
                            AND status IN ('OPEN', 'PARTIALLY_SETTLED')
                            THEN outstanding_amount ELSE 0 END), 0) AS payable,
          COALESCE(SUM(CASE WHEN obligation_type = 'RECEIVABLE'
                            AND status IN ('OPEN', 'PARTIALLY_SETTLED')
                            AND due_date IS NOT NULL AND due_date < ?
                            THEN outstanding_amount ELSE 0 END), 0) AS overdue_receivable,
          COALESCE(SUM(CASE WHEN obligation_type = 'PAYABLE'
                            AND status IN ('OPEN', 'PARTIALLY_SETTLED')
                            AND due_date IS NOT NULL AND due_date < ?
                            THEN outstanding_amount ELSE 0 END), 0) AS overdue_payable
        FROM obligations
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
        `,
      )
      .bind(
        today,
        today,
        context.tenantId,
        context.financeTenantId,
        context.organizationId,
      )
      .first<OutstandingRow>();

    return {
      receivable: amount(row?.receivable),
      payable: amount(row?.payable),
      overdueReceivable: amount(row?.overdue_receivable),
      overduePayable: amount(row?.overdue_payable),
    };
  }

  private async settlementAggregate(
    context: CashBankSettlementContext,
  ) {
    const row = await this.db
      .prepare(
        `
        SELECT
          COALESCE(SUM(CASE WHEN s.status = 'ACTIVE'
                            THEN s.net_settlement_amount ELSE 0 END), 0) AS active_amount,
          COALESCE(SUM(CASE WHEN s.status = 'ACTIVE'
                            THEN COALESCE(m.allocated_amount, 0) ELSE 0 END), 0) AS allocated_amount,
          COALESCE(SUM(CASE WHEN s.status = 'ACTIVE'
                            THEN s.net_settlement_amount - COALESCE(m.allocated_amount, 0)
                            ELSE 0 END), 0) AS unallocated_amount,
          COALESCE(SUM(CASE WHEN s.status = 'ACTIVE' AND s.settlement_type = 'ADVANCE'
                            THEN s.net_settlement_amount - COALESCE(m.allocated_amount, 0)
                            ELSE 0 END), 0) AS advance_amount
        FROM settlements s
        LEFT JOIN (
          SELECT settlement_id, SUM(net_amount) AS allocated_amount
          FROM settlement_matches
          GROUP BY settlement_id
        ) m ON m.settlement_id = s.id
        WHERE s.tenant_id = ?
          AND s.finance_tenant_id = ?
          AND s.organization_id = ?
        `,
      )
      .bind(
        context.tenantId,
        context.financeTenantId,
        context.organizationId,
      )
      .first<SettlementRow>();

    return {
      activeAmount: amount(row?.active_amount),
      allocatedAmount: amount(row?.allocated_amount),
      unallocatedAmount: amount(row?.unallocated_amount),
      advanceAmount: amount(row?.advance_amount),
    };
  }

  private voucherConfig(voucherType: CashBankVoucherType) {
    if (voucherType === "RECEIPT") {
      return {
        tableName: "finance_receipt_vouchers",
        amountColumn: "total_amount",
        eventTable: "finance_receipt_voucher_events",
        eventForeignKey: "receipt_voucher_id",
      };
    }

    if (voucherType === "PAYMENT") {
      return {
        tableName: "finance_payment_vouchers",
        amountColumn: "total_amount",
        eventTable: "finance_payment_voucher_events",
        eventForeignKey: "payment_voucher_id",
      };
    }

    return {
      tableName: "finance_contra_vouchers",
      amountColumn: "amount",
      eventTable: "finance_contra_voucher_events",
      eventForeignKey: "contra_voucher_id",
    };
  }
}
