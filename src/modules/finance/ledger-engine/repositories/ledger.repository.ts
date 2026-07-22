// ===== PART 1 OF 4 =====

import {
  BaseFinanceRepository,
  type FinanceD1Database,
} from "../../shared/base/BaseFinanceRepository";

import type {
  LedgerAccountBalance,
  LedgerDailyBalance,
  LedgerEntry,
  LedgerEvent,
  LedgerQueryParams,
} from "../entities/ledger.types";

type LedgerEntryRow = {
  id: string;
  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;
  posting_request_id: string;
  account_id: string;
  party_id: string | null;
  financial_year_id: string;
  accounting_period_id: string | null;
  transaction_date: string;
  reference_number: string | null;
  narration: string | null;
  debit: number;
  credit: number;
  running_balance: number;
  reversed_entry_id: string | null;
  is_reversal: number;
  created_at: string;
  created_by: string | null;
  updated_at: string | null;
  updated_by: string | null;
  deleted_at: string | null;
  deleted_by: string | null;
  version: number;
};

type LedgerDailyBalanceRow = {
  id: string;
  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;
  account_id: string;
  balance_date: string;
  total_debit: number;
  total_credit: number;
  closing_balance: number;
  created_at: string;
  updated_at: string | null;
  version: number;
};

type LedgerEventRow = {
  id: string;
  ledger_entry_id: string;
  event_name: string;
  event_payload: string | null;
  occurred_at: string;
  occurred_by: string | null;
};

export type CreateLedgerEntryRecord = {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  postingRequestId: string;
  accountId: string;
  partyId: string | null;
  financialYearId: string;
  accountingPeriodId: string | null;
  transactionDate: string;
  referenceNumber: string | null;
  narration: string | null;
  debit: number;
  credit: number;
  runningBalance: number;
  reversedEntryId: string | null;
  isReversal: boolean;
  createdBy: string | null;
  now: string;
};

export type CreateLedgerEventRecord = {
  id: string;
  ledgerEntryId: string;
  eventName: string;
  eventPayload: string | null;
  occurredAt: string;
  occurredBy: string | null;
};

export type LedgerSummary = {
  totalEntries: number;
  totalDebit: number;
  totalCredit: number;
  difference: number;
};

function mapLedgerEntry(row: LedgerEntryRow): LedgerEntry {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    financeTenantId: row.finance_tenant_id,
    organizationId: row.organization_id,
    postingRequestId: row.posting_request_id,
    accountId: row.account_id,
    partyId: row.party_id,
    financialYearId: row.financial_year_id,
    accountingPeriodId: row.accounting_period_id,
    transactionDate: row.transaction_date,
    referenceNumber: row.reference_number,
    narration: row.narration,
    debit: Number(row.debit || 0),
    credit: Number(row.credit || 0),
    runningBalance: Number(row.running_balance || 0),
    reversedEntryId: row.reversed_entry_id,
    isReversal: Number(row.is_reversal || 0) === 1,
    createdAt: row.created_at,
    createdBy: row.created_by,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
    deletedAt: row.deleted_at,
    deletedBy: row.deleted_by,
    version: Number(row.version || 1),
  };
}

function mapDailyBalance(row: LedgerDailyBalanceRow): LedgerDailyBalance {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    financeTenantId: row.finance_tenant_id,
    organizationId: row.organization_id,
    accountId: row.account_id,
    balanceDate: row.balance_date,
    totalDebit: Number(row.total_debit || 0),
    totalCredit: Number(row.total_credit || 0),
    closingBalance: Number(row.closing_balance || 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    version: Number(row.version || 1),
  };
}

function mapLedgerEvent(row: LedgerEventRow): LedgerEvent {
  return {
    id: row.id,
    ledgerEntryId: row.ledger_entry_id,
    eventName: row.event_name,
    eventPayload: row.event_payload,
    occurredAt: row.occurred_at,
    occurredBy: row.occurred_by,
  };
}

export class LedgerRepository extends BaseFinanceRepository {
  constructor(db: FinanceD1Database) {
    super(db);
  }
    async createEntry(record: CreateLedgerEntryRecord): Promise<void> {
    await this.run(
      `
      INSERT INTO finance_ledger_entries (
        id,
        tenant_id,
        finance_tenant_id,
        organization_id,
        posting_request_id,
        account_id,
        party_id,
        financial_year_id,
        accounting_period_id,
        transaction_date,
        reference_number,
        narration,
        debit,
        credit,
        running_balance,
        reversed_entry_id,
        is_reversal,
        created_at,
        created_by,
        updated_at,
        updated_by
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        record.id,
        record.tenantId,
        record.financeTenantId,
        record.organizationId,
        record.postingRequestId,
        record.accountId,
        record.partyId,
        record.financialYearId,
        record.accountingPeriodId,
        record.transactionDate,
        record.referenceNumber,
        record.narration,
        record.debit,
        record.credit,
        record.runningBalance,
        record.reversedEntryId,
        this.boolToInt(record.isReversal),
        record.now,
        record.createdBy,
        record.now,
        record.createdBy,
      ],
    );
  }

  async createEntries(records: CreateLedgerEntryRecord[]): Promise<void> {
    for (const record of records) {
      await this.createEntry(record);
    }
  }

  async getEntryById(
    tenantId: string,
    financeTenantId: string,
    organizationId: string,
    entryId: string,
  ): Promise<LedgerEntry | null> {
    const row = await this.first<LedgerEntryRow>(
      `
      SELECT *
      FROM finance_ledger_entries
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
        AND deleted_at IS NULL
      LIMIT 1
      `,
      [tenantId, financeTenantId, organizationId, entryId],
    );

    return row ? mapLedgerEntry(row) : null;
  }

  async listEntries(params: LedgerQueryParams): Promise<LedgerEntry[]> {
    const conditions: string[] = [
      "tenant_id = ?",
      "finance_tenant_id = ?",
      "organization_id = ?",
      "deleted_at IS NULL",
    ];

    const bindings: Array<string | number | null> = [
      params.tenantId,
      params.financeTenantId,
      params.organizationId,
    ];

    if (params.accountId) {
      conditions.push("account_id = ?");
      bindings.push(params.accountId);
    }

    if (params.partyId) {
      conditions.push("party_id = ?");
      bindings.push(params.partyId);
    }

    if (params.postingRequestId) {
      conditions.push("posting_request_id = ?");
      bindings.push(params.postingRequestId);
    }

    if (params.fromDate) {
      conditions.push("transaction_date >= ?");
      bindings.push(params.fromDate);
    }

    if (params.toDate) {
      conditions.push("transaction_date <= ?");
      bindings.push(params.toDate);
    }

    const rows = await this.all<LedgerEntryRow>(
      `
      SELECT *
      FROM finance_ledger_entries
      WHERE ${conditions.join(" AND ")}
      ORDER BY transaction_date ASC, created_at ASC, id ASC
      `,
      bindings,
    );

    return rows.map(mapLedgerEntry);
  }

  async listAccountLedger(
    tenantId: string,
    financeTenantId: string,
    organizationId: string,
    accountId: string,
    fromDate?: string,
    toDate?: string,
  ): Promise<LedgerEntry[]> {
    return this.listEntries({
      tenantId,
      financeTenantId,
      organizationId,
      accountId,
      fromDate,
      toDate,
    });
  }

  async listPartyLedger(
    tenantId: string,
    financeTenantId: string,
    organizationId: string,
    partyId: string,
    fromDate?: string,
    toDate?: string,
  ): Promise<LedgerEntry[]> {
    return this.listEntries({
      tenantId,
      financeTenantId,
      organizationId,
      partyId,
      fromDate,
      toDate,
    });
  }

  async listPostingLedger(
    tenantId: string,
    financeTenantId: string,
    organizationId: string,
    postingRequestId: string,
  ): Promise<LedgerEntry[]> {
    return this.listEntries({
      tenantId,
      financeTenantId,
      organizationId,
      postingRequestId,
    });
  }
    async getLastRunningBalance(
    tenantId: string,
    financeTenantId: string,
    organizationId: string,
    accountId: string,
  ): Promise<number> {
    const row = await this.first<{ running_balance: number }>(
      `
      SELECT running_balance
      FROM finance_ledger_entries
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND account_id = ?
        AND deleted_at IS NULL
      ORDER BY transaction_date DESC, created_at DESC, id DESC
      LIMIT 1
      `,
      [tenantId, financeTenantId, organizationId, accountId],
    );

    return Number(row?.running_balance || 0);
  }

  async getDailyBalance(
    tenantId: string,
    financeTenantId: string,
    organizationId: string,
    accountId: string,
    balanceDate: string,
  ): Promise<LedgerDailyBalance | null> {
    const row = await this.first<LedgerDailyBalanceRow>(
      `
      SELECT *
      FROM finance_ledger_daily_balances
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND account_id = ?
        AND balance_date = ?
      LIMIT 1
      `,
      [
        tenantId,
        financeTenantId,
        organizationId,
        accountId,
        balanceDate,
      ],
    );

    return row ? mapDailyBalance(row) : null;
  }

  async upsertDailyBalance(record: {
    id: string;
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    accountId: string;
    balanceDate: string;
    debit: number;
    credit: number;
    closingBalance: number;
    now: string;
  }): Promise<void> {
    await this.run(
      `
      INSERT INTO finance_ledger_daily_balances (
        id,
        tenant_id,
        finance_tenant_id,
        organization_id,
        account_id,
        balance_date,
        total_debit,
        total_credit,
        closing_balance,
        created_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(organization_id, account_id, balance_date)
      DO UPDATE SET
        total_debit = total_debit + excluded.total_debit,
        total_credit = total_credit + excluded.total_credit,
        closing_balance = excluded.closing_balance,
        updated_at = excluded.updated_at,
        version = version + 1
      `,
      [
        record.id,
        record.tenantId,
        record.financeTenantId,
        record.organizationId,
        record.accountId,
        record.balanceDate,
        record.debit,
        record.credit,
        record.closingBalance,
        record.now,
        record.now,
      ],
    );
  }

  async recordEvent(record: CreateLedgerEventRecord): Promise<void> {
    await this.run(
      `
      INSERT INTO finance_ledger_events (
        id,
        ledger_entry_id,
        event_name,
        event_payload,
        occurred_at,
        occurred_by
      )
      VALUES (?, ?, ?, ?, ?, ?)
      `,
      [
        record.id,
        record.ledgerEntryId,
        record.eventName,
        record.eventPayload,
        record.occurredAt,
        record.occurredBy,
      ],
    );
  }

  async listEvents(ledgerEntryId: string): Promise<LedgerEvent[]> {
    const rows = await this.all<LedgerEventRow>(
      `
      SELECT *
      FROM finance_ledger_events
      WHERE ledger_entry_id = ?
      ORDER BY occurred_at DESC
      `,
      [ledgerEntryId],
    );

    return rows.map(mapLedgerEvent);
  }
    async getAccountBalance(
    tenantId: string,
    financeTenantId: string,
    organizationId: string,
    accountId: string,
  ): Promise<LedgerAccountBalance> {
    const row = await this.first<{
      totalDebit: number;
      totalCredit: number;
      closingBalance: number;
    }>(
      `
      SELECT
        COALESCE(SUM(debit),0)  AS totalDebit,
        COALESCE(SUM(credit),0) AS totalCredit,
        COALESCE(MAX(running_balance),0) AS closingBalance
      FROM finance_ledger_entries
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND account_id = ?
        AND deleted_at IS NULL
      `,
      [
        tenantId,
        financeTenantId,
        organizationId,
        accountId,
      ],
    );

    return {
      accountId,
      totalDebit: Number(row?.totalDebit ?? 0),
      totalCredit: Number(row?.totalCredit ?? 0),
      closingBalance: Number(row?.closingBalance ?? 0),
    };
  }

  async getTrialBalanceSource(
    tenantId: string,
    financeTenantId: string,
    organizationId: string,
  ): Promise<LedgerAccountBalance[]> {
    const rows = await this.all<{
      account_id: string;
      totalDebit: number;
      totalCredit: number;
      closingBalance: number;
    }>(
      `
      SELECT
        account_id,
        COALESCE(SUM(debit),0) AS totalDebit,
        COALESCE(SUM(credit),0) AS totalCredit,
        COALESCE(MAX(running_balance),0) AS closingBalance
      FROM finance_ledger_entries
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND deleted_at IS NULL
      GROUP BY account_id
      ORDER BY account_id
      `,
      [
        tenantId,
        financeTenantId,
        organizationId,
      ],
    );

    return rows.map((row) => ({
      accountId: row.account_id,
      totalDebit: Number(row.totalDebit),
      totalCredit: Number(row.totalCredit),
      closingBalance: Number(row.closingBalance),
    }));
  }

  async getLedgerSummary(
    tenantId: string,
    financeTenantId: string,
    organizationId: string,
  ): Promise<LedgerSummary> {
    const row = await this.first<{
      totalEntries: number;
      totalDebit: number;
      totalCredit: number;
    }>(
      `
      SELECT
        COUNT(*) AS totalEntries,
        COALESCE(SUM(debit),0) AS totalDebit,
        COALESCE(SUM(credit),0) AS totalCredit
      FROM finance_ledger_entries
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND deleted_at IS NULL
      `,
      [
        tenantId,
        financeTenantId,
        organizationId,
      ],
    );

    const totalDebit = Number(row?.totalDebit ?? 0);
    const totalCredit = Number(row?.totalCredit ?? 0);

    return {
      totalEntries: Number(row?.totalEntries ?? 0),
      totalDebit,
      totalCredit,
      difference: totalDebit - totalCredit,
    };
  }
}