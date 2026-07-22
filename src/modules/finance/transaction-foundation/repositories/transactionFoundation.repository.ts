import {
  BaseFinanceRepository,
  type FinanceD1Database,
} from "../../shared/base/BaseFinanceRepository";

export interface PartyReferenceRow {
  id: string;
  party_code: string;
  display_name: string;
  legal_name: string | null;
  party_kind: "ORGANIZATION" | "INDIVIDUAL";
  status: "ACTIVE" | "INACTIVE" | "BLOCKED" | "ARCHIVED";
}

export interface AccountReferenceRow {
  id: string;
  account_code: string;
  account_name: string;
  short_name: string | null;
  account_type: "ASSET" | "LIABILITY" | "EQUITY" | "INCOME" | "EXPENSE";
  natural_balance: "DEBIT" | "CREDIT";
  posting_allowed: number;
  control_account: number;
  cash_account: number;
  bank_account: number;
  status: "ACTIVE" | "INACTIVE";
}

export interface SettlementAccountReferenceRow {
  id: string;
  code: string;
  name: string;
  account_type: string;
  posting_account_id: string;
  currency_code: string;
  direction: "INBOUND" | "OUTBOUND" | "BOTH";
  bank_name: string | null;
  bank_account_number_last4: string | null;
  status: "ACTIVE" | "INACTIVE";
}

export interface PartyAccountingProfileReferenceRow {
  party_id: string;
  receivable_control_account_id: string | null;
  payable_control_account_id: string | null;
  advance_received_account_id: string | null;
  advance_paid_account_id: string | null;
  credit_limit: number;
  credit_days: number;
  status: "ACTIVE" | "INACTIVE";
}

export interface OrganizationDefaultsReferenceRow {
  receivable_control_account_id: string | null;
  payable_control_account_id: string | null;
  advance_received_account_id: string | null;
  advance_paid_account_id: string | null;
  round_off_account_id: string | null;
  bank_charges_account_id: string | null;
  suspense_account_id: string | null;
  output_cgst_account_id: string | null;
  output_sgst_account_id: string | null;
  output_igst_account_id: string | null;
  output_utgst_account_id: string | null;
  output_cess_account_id: string | null;
  default_receipt_settlement_account_id: string | null;
  default_payment_settlement_account_id: string | null;
  posting_tolerance: number;
  settlement_tolerance: number;
  status: "ACTIVE" | "INACTIVE";
}

export class TransactionFoundationRepository extends BaseFinanceRepository {
  public constructor(db: FinanceD1Database) {
    super(db);
  }

  public context(tenantCode: string, organizationId: string) {
    return this.resolveContext(tenantCode, organizationId);
  }

  public async listParties(
    coreTenantId: string,
    filter: {
      search: string | null;
      partyKind: "ORGANIZATION" | "INDIVIDUAL" | null;
      limit: number;
    },
  ): Promise<PartyReferenceRow[]> {
    const where = [
      "tenant_id = ?",
      "status = 'ACTIVE'",
    ];
    const bindings: Array<string | number | null> = [coreTenantId];

    if (filter.partyKind) {
      where.push("party_kind = ?");
      bindings.push(filter.partyKind);
    }

    if (filter.search) {
      where.push(
        "(UPPER(display_name) LIKE ? OR UPPER(party_code) LIKE ? OR UPPER(COALESCE(legal_name, '')) LIKE ?)",
      );
      const term = `%${filter.search.toUpperCase()}%`;
      bindings.push(term, term, term);
    }

    bindings.push(filter.limit);

    return this.all<PartyReferenceRow>(
      `SELECT id, party_code, display_name, legal_name, party_kind, status
       FROM parties
       WHERE ${where.join(" AND ")}
       ORDER BY display_name ASC, party_code ASC
       LIMIT ?`,
      bindings,
    );
  }

  public party(
    coreTenantId: string,
    partyId: string,
  ): Promise<PartyReferenceRow | null> {
    return this.first<PartyReferenceRow>(
      `SELECT id, party_code, display_name, legal_name, party_kind, status
       FROM parties
       WHERE tenant_id = ?
         AND id = ?
         AND status <> 'ARCHIVED'`,
      [coreTenantId, partyId],
    );
  }

  public async listAccounts(
    financeTenantId: string,
    organizationId: string,
    filter: {
      search: string | null;
      accountType: string | null;
      postingAllowedOnly: boolean;
      cashOrBankOnly: boolean;
      limit: number;
    },
  ): Promise<AccountReferenceRow[]> {
    const where = [
      "finance_tenant_id = ?",
      "organization_id = ?",
      "status = 'ACTIVE'",
      "deleted_at IS NULL",
    ];
    const bindings: Array<string | number | null> = [
      financeTenantId,
      organizationId,
    ];

    if (filter.postingAllowedOnly) {
      where.push("posting_allowed = 1");
    }

    if (filter.cashOrBankOnly) {
      where.push("(cash_account = 1 OR bank_account = 1)");
    }

    if (filter.accountType) {
      where.push("account_type = ?");
      bindings.push(filter.accountType);
    }

    if (filter.search) {
      where.push(
        "(UPPER(account_name) LIKE ? OR UPPER(account_code) LIKE ? OR UPPER(COALESCE(short_name, '')) LIKE ?)",
      );
      const term = `%${filter.search.toUpperCase()}%`;
      bindings.push(term, term, term);
    }

    bindings.push(filter.limit);

    return this.all<AccountReferenceRow>(
      `SELECT
         id,
         account_code,
         account_name,
         short_name,
         account_type,
         natural_balance,
         posting_allowed,
         control_account,
         cash_account,
         bank_account,
         status
       FROM finance_accounts
       WHERE ${where.join(" AND ")}
       ORDER BY account_code ASC, account_name ASC
       LIMIT ?`,
      bindings,
    );
  }

  public account(
    financeTenantId: string,
    organizationId: string,
    accountId: string,
  ): Promise<AccountReferenceRow | null> {
    return this.first<AccountReferenceRow>(
      `SELECT
         id,
         account_code,
         account_name,
         short_name,
         account_type,
         natural_balance,
         posting_allowed,
         control_account,
         cash_account,
         bank_account,
         status
       FROM finance_accounts
       WHERE finance_tenant_id = ?
         AND organization_id = ?
         AND id = ?
         AND deleted_at IS NULL`,
      [financeTenantId, organizationId, accountId],
    );
  }

  public async listSettlementAccounts(
    financeTenantId: string,
    organizationId: string,
    filter: {
      search: string | null;
      direction: "INBOUND" | "OUTBOUND" | "BOTH" | null;
      currencyCode: string | null;
      limit: number;
    },
  ): Promise<SettlementAccountReferenceRow[]> {
    const where = [
      "finance_tenant_id = ?",
      "organization_id = ?",
      "status = 'ACTIVE'",
      "deleted_at IS NULL",
    ];
    const bindings: Array<string | number | null> = [
      financeTenantId,
      organizationId,
    ];

    if (filter.direction && filter.direction !== "BOTH") {
      where.push("direction IN (?, 'BOTH')");
      bindings.push(filter.direction);
    }

    if (filter.currencyCode) {
      where.push("currency_code = ?");
      bindings.push(filter.currencyCode);
    }

    if (filter.search) {
      where.push(
        "(UPPER(name) LIKE ? OR UPPER(code) LIKE ? OR UPPER(COALESCE(bank_name, '')) LIKE ?)",
      );
      const term = `%${filter.search.toUpperCase()}%`;
      bindings.push(term, term, term);
    }

    bindings.push(filter.limit);

    return this.all<SettlementAccountReferenceRow>(
      `SELECT
         id,
         code,
         name,
         account_type,
         posting_account_id,
         currency_code,
         direction,
         bank_name,
         bank_account_number_last4,
         status
       FROM finance_settlement_accounts
       WHERE ${where.join(" AND ")}
       ORDER BY name ASC, code ASC
       LIMIT ?`,
      bindings,
    );
  }

  public settlementAccount(
    financeTenantId: string,
    organizationId: string,
    settlementAccountId: string,
  ): Promise<SettlementAccountReferenceRow | null> {
    return this.first<SettlementAccountReferenceRow>(
      `SELECT
         id,
         code,
         name,
         account_type,
         posting_account_id,
         currency_code,
         direction,
         bank_name,
         bank_account_number_last4,
         status
       FROM finance_settlement_accounts
       WHERE finance_tenant_id = ?
         AND organization_id = ?
         AND id = ?
         AND deleted_at IS NULL`,
      [financeTenantId, organizationId, settlementAccountId],
    );
  }

  public partyAccountingProfile(
    financeTenantId: string,
    organizationId: string,
    partyId: string,
  ): Promise<PartyAccountingProfileReferenceRow | null> {
    return this.first<PartyAccountingProfileReferenceRow>(
      `SELECT
         party_id,
         receivable_control_account_id,
         payable_control_account_id,
         advance_received_account_id,
         advance_paid_account_id,
         credit_limit,
         credit_days,
         status
       FROM finance_party_accounting_profiles
       WHERE finance_tenant_id = ?
         AND organization_id = ?
         AND party_id = ?
         AND deleted_at IS NULL`,
      [financeTenantId, organizationId, partyId],
    );
  }

  public organizationDefaults(
    financeTenantId: string,
    organizationId: string,
  ): Promise<OrganizationDefaultsReferenceRow | null> {
    return this.first<OrganizationDefaultsReferenceRow>(
      `SELECT
         receivable_control_account_id,
         payable_control_account_id,
         advance_received_account_id,
         advance_paid_account_id,
         round_off_account_id,
         bank_charges_account_id,
         suspense_account_id,
         default_receipt_settlement_account_id,
         default_payment_settlement_account_id,
         posting_tolerance,
         settlement_tolerance,
         status
       FROM finance_organization_defaults
       WHERE finance_tenant_id = ?
         AND organization_id = ?
         AND deleted_at IS NULL`,
      [financeTenantId, organizationId],
    );
  }

  public async accountSignedBalance(
    financeTenantId: string,
    organizationId: string,
    accountId: string,
  ): Promise<number> {
    const row = await this.first<{
      signed_balance: number | null;
    }>(
      `SELECT
         COALESCE(
           SUM(
             CASE
               WHEN is_reversal = 1
                 THEN 0
               ELSE debit - credit
             END
           ),
           0
         ) AS signed_balance
       FROM finance_ledger_entries
       WHERE finance_tenant_id = ?
         AND organization_id = ?
         AND account_id = ?
         AND deleted_at IS NULL`,
      [
        financeTenantId,
        organizationId,
        accountId,
      ],
    );

    return Number(row?.signed_balance ?? 0);
  }

  public async partyOutstanding(
    coreTenantId: string,
    financeTenantId: string,
    organizationId: string,
    partyId: string,
  ): Promise<number> {
    const row = await this.first<{ outstanding: number | null }>(
      `SELECT SUM(outstanding_amount) AS outstanding
       FROM finance_document_outstanding
       WHERE tenant_id = ?
         AND finance_tenant_id = ?
         AND organization_id = ?
         AND party_id = ?
         AND outstanding_status IN ('OPEN', 'PARTIALLY_SETTLED', 'OVERPAID')`,
      [coreTenantId, financeTenantId, organizationId, partyId],
    );

    return Number(row?.outstanding ?? 0);
  }
}
