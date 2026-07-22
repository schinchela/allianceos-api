import {
  BaseFinanceRepository,
  type FinanceD1Database,
} from "../../../shared/base/BaseFinanceRepository";
import type { BankVoucherFingerprint } from "../entities";

interface FingerprintRow {
  source_engine: string;
  source_type: string;
  source_id: string;
  posting_request_id: string;
  ledger_entry_id: string;
  ledger_account_id: string;
  transaction_date: string;
  reference_number: string | null;
  posting_reference_number: string | null;
  narration: string | null;
  posting_narration: string | null;
  debit: number;
  credit: number;
}

export class BankVoucherFingerprintRepository extends BaseFinanceRepository {
  constructor(db: FinanceD1Database) {
    super(db);
  }

  async listFingerprints(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    bankAccountId: string;
    fromDate: string | null;
    toDate: string | null;
  }): Promise<BankVoucherFingerprint[]> {
    const where = [
      "le.tenant_id = ?",
      "le.finance_tenant_id = ?",
      "le.organization_id = ?",
      "le.account_id = ?",
      "le.deleted_at IS NULL",
      "pr.deleted_at IS NULL",
      "pr.status IN ('POSTED', 'REVERSED')",
    ];

    const bindings: Array<string | number | null> = [
      params.tenantId,
      params.financeTenantId,
      params.organizationId,
      params.bankAccountId,
    ];

    if (params.fromDate) {
      where.push("le.transaction_date >= ?");
      bindings.push(params.fromDate);
    }

    if (params.toDate) {
      where.push("le.transaction_date <= ?");
      bindings.push(params.toDate);
    }

    const rows = await this.all<FingerprintRow>(
      `
      SELECT
        pr.source_engine,
        pr.source_type,
        pr.source_id,
        pr.id AS posting_request_id,
        le.id AS ledger_entry_id,
        le.account_id AS ledger_account_id,
        le.transaction_date,
        le.reference_number,
        pr.reference_number AS posting_reference_number,
        le.narration,
        pr.narration AS posting_narration,
        le.debit,
        le.credit
      FROM finance_ledger_entries le
      INNER JOIN finance_posting_requests pr
        ON pr.id = le.posting_request_id
       AND pr.tenant_id = le.tenant_id
       AND pr.finance_tenant_id = le.finance_tenant_id
       AND pr.organization_id = le.organization_id
      WHERE ${where.join(" AND ")}
      ORDER BY le.transaction_date ASC, le.created_at ASC, le.id ASC
      `,
      bindings,
    );

    return rows.map((row) => {
      const debit = Number(row.debit || 0);
      const credit = Number(row.credit || 0);
      const amount = Math.max(Math.abs(debit), Math.abs(credit));
      const referenceNumber =
        row.reference_number ?? row.posting_reference_number ?? null;
      const narration = row.narration ?? row.posting_narration ?? null;

      return {
        sourceEngine: row.source_engine,
        sourceType: row.source_type,
        sourceId: row.source_id,
        postingRequestId: row.posting_request_id,
        ledgerEntryId: row.ledger_entry_id,
        ledgerAccountId: row.ledger_account_id,
        transactionDate: row.transaction_date,
        referenceNumber,
        narration,
        debit,
        credit,
        amount,
        direction: debit > 0 ? "INFLOW" : "OUTFLOW",
        tokens: this.buildTokens({
          sourceType: row.source_type,
          sourceId: row.source_id,
          referenceNumber,
          narration,
        }),
      };
    });
  }

  private buildTokens(params: {
    sourceType: string;
    sourceId: string;
    referenceNumber: string | null;
    narration: string | null;
  }): string[] {
    const raw = [
      params.sourceType,
      params.sourceId,
      params.referenceNumber ?? "",
      params.narration ?? "",
    ].join(" ");

    return Array.from(
      new Set(
        raw
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, " ")
          .split(" ")
          .map((token) => token.trim())
          .filter((token) => token.length >= 3),
      ),
    );
  }
}