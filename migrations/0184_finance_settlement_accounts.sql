PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS finance_settlement_accounts (
  id TEXT PRIMARY KEY,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  account_type TEXT NOT NULL CHECK (
    account_type IN ('CASH','BANK','CLEARING','WALLET','CARD_SETTLEMENT','OTHER')
  ),
  posting_account_id TEXT NOT NULL,
  currency_code TEXT NOT NULL,
  direction TEXT NOT NULL DEFAULT 'BOTH' CHECK (
    direction IN ('INBOUND','OUTBOUND','BOTH')
  ),
  default_for_receipts INTEGER NOT NULL DEFAULT 0 CHECK (default_for_receipts IN (0,1)),
  default_for_payments INTEGER NOT NULL DEFAULT 0 CHECK (default_for_payments IN (0,1)),
  reconciliation_required INTEGER NOT NULL DEFAULT 0 CHECK (reconciliation_required IN (0,1)),
  clearing_required INTEGER NOT NULL DEFAULT 0 CHECK (clearing_required IN (0,1)),
  bank_name TEXT,
  bank_account_name TEXT,
  bank_account_number_last4 TEXT,
  ifsc_code TEXT,
  swift_code TEXT,
  wallet_provider TEXT,
  compatible_payment_method_ids_json TEXT,
  metadata_json TEXT,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','INACTIVE')),
  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT NOT NULL,
  updated_by TEXT,
  deleted_at TEXT,
  deleted_by TEXT,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  FOREIGN KEY (finance_tenant_id) REFERENCES finance_tenants(id),
  FOREIGN KEY (organization_id) REFERENCES finance_organizations(id),
  FOREIGN KEY (posting_account_id) REFERENCES finance_accounts(id)
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_finance_settlement_accounts_code_live
  ON finance_settlement_accounts(finance_tenant_id, organization_id, code)
  WHERE deleted_at IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS ux_finance_settlement_accounts_default_receipt
  ON finance_settlement_accounts(finance_tenant_id, organization_id, currency_code)
  WHERE deleted_at IS NULL AND status = 'ACTIVE' AND default_for_receipts = 1;

CREATE UNIQUE INDEX IF NOT EXISTS ux_finance_settlement_accounts_default_payment
  ON finance_settlement_accounts(finance_tenant_id, organization_id, currency_code)
  WHERE deleted_at IS NULL AND status = 'ACTIVE' AND default_for_payments = 1;

CREATE INDEX IF NOT EXISTS ix_finance_settlement_accounts_list
  ON finance_settlement_accounts(finance_tenant_id, organization_id, status, name)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS ix_finance_settlement_accounts_posting
  ON finance_settlement_accounts(finance_tenant_id, organization_id, posting_account_id)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS ix_finance_settlement_accounts_currency
  ON finance_settlement_accounts(finance_tenant_id, organization_id, currency_code, status)
  WHERE deleted_at IS NULL;
