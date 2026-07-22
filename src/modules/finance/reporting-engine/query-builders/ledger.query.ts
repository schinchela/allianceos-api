import type { FinanceReportFilter } from "../entities/reporting.types";

export interface LedgerReportQuery {
  sql: string;
  bindings: Array<string | number | null>;
}

export class LedgerReportQueryBuilder {
  static buildLedgerEntriesQuery(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    filters: FinanceReportFilter;
    accountId?: string | null;
    cashOnly?: boolean;
    bankOnly?: boolean;
  }): LedgerReportQuery {
    const bindings: Array<string | number | null> = [
      params.tenantId,
      params.financeTenantId,
      params.organizationId,
    ];

    const conditions = [
      "le.tenant_id = ?",
      "le.finance_tenant_id = ?",
      "le.organization_id = ?",
      "le.deleted_at IS NULL",
    ];

    if (params.filters.financialYearId) {
      conditions.push("le.financial_year_id = ?");
      bindings.push(params.filters.financialYearId);
    }

    if (params.filters.fromDate) {
      conditions.push("le.transaction_date >= ?");
      bindings.push(params.filters.fromDate);
    }

    if (params.filters.toDate) {
      conditions.push("le.transaction_date <= ?");
      bindings.push(params.filters.toDate);
    }

    if (params.accountId || params.filters.accountId) {
      conditions.push("le.account_id = ?");
      bindings.push(params.accountId || params.filters.accountId || null);
    }

    if (params.filters.partyId) {
      conditions.push("le.party_id = ?");
      bindings.push(params.filters.partyId);
    }

    if (params.cashOnly) {
      conditions.push(
        "COALESCE(settlement_posting_account.cash_account, fa.cash_account, 0) = 1",
      );
    }

    if (params.bankOnly) {
      conditions.push(
        "COALESCE(settlement_posting_account.bank_account, fa.bank_account, 0) = 1",
      );
    }

    return {
      sql: `
        SELECT
          le.id AS ledger_entry_id,
          le.posting_request_id,
          le.transaction_date,
          le.reference_number,
          le.narration,
          COALESCE(
            settlement_posting_account.id,
            fa.id,
            le.account_id
          ) AS account_id,
          COALESCE(
            settlement_posting_account.account_code,
            fa.account_code,
            settlement_account.code
          ) AS account_code,
          COALESCE(
            settlement_posting_account.account_name,
            fa.account_name,
            settlement_account.name
          ) AS account_name,
          COALESCE(
            settlement_posting_account.account_type,
            fa.account_type,
            settlement_account.account_type
          ) AS account_type,
          le.party_id,
          le.debit,
          le.credit,
          le.running_balance
        FROM finance_ledger_entries le
        LEFT JOIN finance_accounts fa
          ON fa.id = le.account_id
         AND fa.organization_id = le.organization_id
        LEFT JOIN finance_settlement_accounts settlement_account
          ON settlement_account.id = le.account_id
         AND settlement_account.finance_tenant_id = le.finance_tenant_id
         AND settlement_account.organization_id = le.organization_id
        LEFT JOIN finance_accounts settlement_posting_account
          ON settlement_posting_account.id =
             settlement_account.posting_account_id
         AND settlement_posting_account.organization_id =
             le.organization_id
        WHERE ${conditions.join(" AND ")}
        ORDER BY le.transaction_date ASC, le.created_at ASC, le.id ASC
      `,
      bindings,
    };
  }

  static buildTrialBalanceQuery(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    filters: FinanceReportFilter;
  }): LedgerReportQuery {
    const bindings: Array<string | number | null> = [
      params.tenantId,
      params.financeTenantId,
      params.organizationId,
    ];

    const conditions = [
      "le.tenant_id = ?",
      "le.finance_tenant_id = ?",
      "le.organization_id = ?",
      "le.deleted_at IS NULL",
    ];

    if (params.filters.financialYearId) {
      conditions.push("le.financial_year_id = ?");
      bindings.push(params.filters.financialYearId);
    }

    if (params.filters.fromDate) {
      conditions.push("le.transaction_date >= ?");
      bindings.push(params.filters.fromDate);
    }

    if (params.filters.toDate) {
      conditions.push("le.transaction_date <= ?");
      bindings.push(params.filters.toDate);
    }

    if (params.filters.accountId) {
  conditions.push("le.account_id = ?");
  bindings.push(params.filters.accountId);
}

if (params.filters.partyId) {
  conditions.push("le.party_id = ?");
  bindings.push(params.filters.partyId);
}

    return {
      sql: `
        SELECT
          COALESCE(
            settlement_posting_account.id,
            fa.id,
            le.account_id
          ) AS account_id,
          COALESCE(
            settlement_posting_account.account_code,
            fa.account_code,
            settlement_account.code
          ) AS account_code,
          COALESCE(
            settlement_posting_account.account_name,
            fa.account_name,
            settlement_account.name
          ) AS account_name,
          COALESCE(
            settlement_posting_account.account_type,
            fa.account_type,
            settlement_account.account_type
          ) AS account_type,
          COALESCE(SUM(le.debit), 0) AS total_debit,
          COALESCE(SUM(le.credit), 0) AS total_credit,
          COALESCE(SUM(le.debit), 0) - COALESCE(SUM(le.credit), 0) AS closing_balance
        FROM finance_ledger_entries le
        LEFT JOIN finance_accounts fa
          ON fa.id = le.account_id
         AND fa.organization_id = le.organization_id
        LEFT JOIN finance_settlement_accounts settlement_account
          ON settlement_account.id = le.account_id
         AND settlement_account.finance_tenant_id = le.finance_tenant_id
         AND settlement_account.organization_id = le.organization_id
        LEFT JOIN finance_accounts settlement_posting_account
          ON settlement_posting_account.id =
             settlement_account.posting_account_id
         AND settlement_posting_account.organization_id =
             le.organization_id
        WHERE ${conditions.join(" AND ")}
        GROUP BY
          COALESCE(
            settlement_posting_account.id,
            fa.id,
            le.account_id
          ),
          COALESCE(
            settlement_posting_account.account_code,
            fa.account_code,
            settlement_account.code
          ),
          COALESCE(
            settlement_posting_account.account_name,
            fa.account_name,
            settlement_account.name
          ),
          COALESCE(
            settlement_posting_account.account_type,
            fa.account_type,
            settlement_account.account_type
          )
        ORDER BY
          COALESCE(
            settlement_posting_account.account_code,
            fa.account_code,
            settlement_account.code
          ) ASC,
          COALESCE(
            settlement_posting_account.id,
            fa.id,
            le.account_id
          ) ASC
      `,
      bindings,
    };
  }
}