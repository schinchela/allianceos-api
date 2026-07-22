import {
  BaseFinanceRepository,
  type FinanceD1Database,
} from "../../shared/base/BaseFinanceRepository";
import type {
  FinancialAuditReadableTrace,
} from "../entities/financialAuditTrace.types";

type PostingRow = {
  id: string;
  source_engine: string;
  source_type: string;
  source_id: string;
  reference_number: string | null;
  posting_date: string;
  financial_year_id: string;
  accounting_period_id: string | null;
  narration: string | null;
  status: string;
  total_debit: number;
  total_credit: number;
  posted_at: string | null;
  reversed_at: string | null;
  reversal_reason: string | null;
  version: number;
};

type LedgerRow = {
  id: string;
  account_code: string;
  account_name: string;
  account_type: string;
  party_code: string | null;
  party_name: string | null;
  party_legal_name: string | null;
  narration: string | null;
  debit: number;
  credit: number;
  transaction_date: string;
  accounting_period_id: string | null;
  is_reversal: number;
  reversed_entry_id: string | null;
};

type LifecycleRow = {
  action_type: string;
  status: string;
  reason_code: string | null;
  reason_name: string | null;
  remarks: string | null;
  performed_at: string;
  performed_by: string | null;
};

type ExceptionRow = {
  severity: string;
  status: string;
  title: string;
  description: string;
  requested_correction: string | null;
  management_response: string | null;
};

export class FinancialAuditTraceRepository
  extends BaseFinanceRepository {
  constructor(db: FinanceD1Database) {
    super(db);
  }

  async getReadableTrace(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    postingRequestId: string;
  }): Promise<FinancialAuditReadableTrace | null> {
    const posting = await this.first<PostingRow>(
      `
      SELECT
        id,
        source_engine,
        source_type,
        source_id,
        reference_number,
        posting_date,
        financial_year_id,
        accounting_period_id,
        narration,
        status,
        total_debit,
        total_credit,
        posted_at,
        reversed_at,
        reversal_reason,
        version
      FROM finance_posting_requests
      WHERE id = ?
        AND tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND deleted_at IS NULL
      LIMIT 1
      `,
      [
        params.postingRequestId,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
      ],
    );

    if (!posting) {
      return null;
    }

    const ledgerRows = await this.all<LedgerRow>(
      `
      SELECT
        le.id,
        a.account_code,
        a.account_name,
        a.account_type,
        p.party_code,
        p.display_name AS party_name,
        p.legal_name AS party_legal_name,
        le.narration,
        le.debit,
        le.credit,
        le.transaction_date,
        le.accounting_period_id,
        le.is_reversal,
        le.reversed_entry_id
      FROM finance_ledger_entries le
      INNER JOIN finance_accounts a
        ON a.id = le.account_id
       AND a.finance_tenant_id = le.finance_tenant_id
       AND a.organization_id = le.organization_id
       AND a.deleted_at IS NULL
      LEFT JOIN parties p
        ON p.id = le.party_id
       AND p.tenant_id = le.tenant_id
      WHERE le.posting_request_id = ?
        AND le.tenant_id = ?
        AND le.finance_tenant_id = ?
        AND le.organization_id = ?
        AND le.deleted_at IS NULL
      ORDER BY
        CASE WHEN le.debit > 0 THEN 1 ELSE 2 END,
        a.account_code,
        le.created_at,
        le.id
      `,
      [
        posting.id,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
      ],
    );

    const lifecycleRows = await this.all<LifecycleRow>(
      `
      SELECT
        ar.action_type,
        ar.status,
        rc.code AS reason_code,
        rc.name AS reason_name,
        ar.remarks,
        COALESCE(ar.completed_at, ar.started_at) AS performed_at,
        COALESCE(ar.completed_by, ar.started_by) AS performed_by
      FROM finance_transaction_action_registry ar
      LEFT JOIN finance_reason_codes rc
        ON rc.id = ar.reason_code_id
      WHERE ar.finance_tenant_id = ?
        AND ar.organization_id = ?
        AND ar.document_id = ?
      ORDER BY performed_at ASC
      `,
      [
        params.financeTenantId,
        params.organizationId,
        posting.source_id,
      ],
    );

    const exceptionRows = await this.all<ExceptionRow>(
      `
      SELECT
        ex.severity,
        ex.status,
        ex.title,
        ex.description,
        ex.requested_correction,
        ex.management_response
      FROM finance_audit_exceptions ex
      INNER JOIN finance_audit_engagement_vouchers ev
        ON ev.id = ex.engagement_voucher_id
      WHERE ex.tenant_id = ?
        AND ex.finance_tenant_id = ?
        AND ex.organization_id = ?
        AND ev.posting_request_id = ?
      ORDER BY ex.created_at ASC
      `,
      [
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        posting.id,
      ],
    );

    return {
      source: {
        engine: posting.source_engine,
        type: posting.source_type,
        reference:
          posting.reference_number ??
          `${posting.source_type} · ${posting.source_id}`,
        documentId: posting.source_id,
      },
      posting: {
        status: posting.status,
        postingDate: posting.posting_date,
        financialYearId: posting.financial_year_id,
        accountingPeriodId:
          posting.accounting_period_id,
        narration: posting.narration,
        totalDebit: Number(posting.total_debit || 0),
        totalCredit: Number(posting.total_credit || 0),
        balanced:
          Math.abs(
            Number(posting.total_debit || 0) -
            Number(posting.total_credit || 0),
          ) < 0.005,
        postedAt: posting.posted_at,
        reversedAt: posting.reversed_at,
        reversalReason: posting.reversal_reason,
        version: Number(posting.version || 1),
      },
      lifecycle: lifecycleRows.map((row) => ({
        action: row.action_type,
        status: row.status,
        reasonCode: row.reason_code,
        reasonName: row.reason_name,
        remarks: row.remarks,
        performedAt: row.performed_at,
        performedBy: row.performed_by,
      })),
      ledgerLines: ledgerRows.map((row, index) => ({
        sequence: index + 1,
        account: {
          code: row.account_code,
          name: row.account_name,
          type: row.account_type,
        },
        party: row.party_code && row.party_name
          ? {
              code: row.party_code,
              name: row.party_name,
              legalName: row.party_legal_name,
            }
          : null,
        narration: row.narration,
        debit: Number(row.debit || 0),
        credit: Number(row.credit || 0),
        transactionDate: row.transaction_date,
        accountingPeriodId:
          row.accounting_period_id,
        isReversal:
          Number(row.is_reversal) === 1,
        reversedEntryReference:
          row.reversed_entry_id,
      })),
      exceptions: exceptionRows.map((row) => ({
        severity: row.severity,
        status: row.status,
        title: row.title,
        description: row.description,
        requestedCorrection:
          row.requested_correction,
        managementResponse:
          row.management_response,
      })),
    };
  }
}
