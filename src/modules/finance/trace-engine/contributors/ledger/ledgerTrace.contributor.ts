import {
  BaseFinanceRepository,
  type FinanceD1Database,
} from "../../../shared/base/BaseFinanceRepository";
import type { TraceContributor } from "../traceContributor.types";

interface LedgerTraceRow {
  id: string;
  account_id: string;
  account_code: string | null;
  account_name: string | null;
  debit: number;
  credit: number;
  transaction_date: string;
  reference_number: string | null;
  narration: string | null;
  running_balance: number;
  reversed_entry_id: string | null;
  is_reversal: number;
  version: number;
}

export class LedgerTraceContributor
  extends BaseFinanceRepository
  implements TraceContributor
{
  readonly code = "LEDGER_TRACE";
  readonly label = "Ledger Trace";

  constructor(db: FinanceD1Database) {
    super(db);
  }

  async contribute(params: Parameters<TraceContributor["contribute"]>[0]) {
    if (!params.trace.posting) {
      return;
    }

    const rows = await this.all<LedgerTraceRow>(
      `
      SELECT
        le.id,
        le.account_id,
        acc.account_code,
        acc.account_name,
        le.debit,
        le.credit,
        le.transaction_date,
        le.reference_number,
        le.narration,
        le.running_balance,
        le.reversed_entry_id,
        le.is_reversal,
        le.version
      FROM finance_ledger_entries le
      LEFT JOIN finance_accounts acc
        ON acc.id = le.account_id
       AND acc.finance_tenant_id = le.finance_tenant_id
       AND acc.organization_id = le.organization_id
      WHERE le.tenant_id = ?
        AND le.finance_tenant_id = ?
        AND le.organization_id = ?
        AND le.posting_request_id = ?
        AND le.deleted_at IS NULL
      ORDER BY le.transaction_date ASC, le.created_at ASC, le.id ASC
      `,
      [
        params.context.tenantId,
        params.context.financeTenantId,
        params.context.organizationId,
        params.trace.posting.postingRequestId,
      ],
    );

    params.trace.ledger = rows.map((row) => ({
      ledgerEntryId: row.id,
      accountId: row.account_id,
      accountCode: row.account_code,
      accountName: row.account_name,
      debit: Number(row.debit || 0),
      credit: Number(row.credit || 0),
      currencyCode: null,
      dimensions: {
        transactionDate: row.transaction_date,
        referenceNumber: row.reference_number,
        narration: row.narration,
        runningBalance: Number(row.running_balance || 0),
        reversedEntryId: row.reversed_entry_id,
        isReversal: Number(row.is_reversal || 0) === 1,
        version: Number(row.version || 1),
      },
    }));
  }
}