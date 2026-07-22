PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS finance_party_accounting_profiles (
  id TEXT PRIMARY KEY,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  party_id TEXT NOT NULL,

  receivable_control_account_id TEXT,
  payable_control_account_id TEXT,
  advance_received_account_id TEXT,
  advance_paid_account_id TEXT,
  deposit_account_id TEXT,
  retention_receivable_account_id TEXT,
  retention_payable_account_id TEXT,

  default_currency TEXT NOT NULL DEFAULT 'INR',
  payment_terms_code TEXT,
  credit_limit NUMERIC NOT NULL DEFAULT 0 CHECK (credit_limit >= 0),
  credit_days INTEGER NOT NULL DEFAULT 0 CHECK (credit_days >= 0),
  settlement_preference TEXT NOT NULL DEFAULT 'EXPLICIT_ALLOCATION' CHECK (
    settlement_preference IN (
      'AUTO',
      'MANUAL',
      'OLDEST_DUE',
      'EXPLICIT_ALLOCATION'
    )
  ),

  withholding_applicable INTEGER NOT NULL DEFAULT 0 CHECK (
    withholding_applicable IN (0, 1)
  ),
  tax_applicable INTEGER NOT NULL DEFAULT 1 CHECK (
    tax_applicable IN (0, 1)
  ),
  compliance_metadata_json TEXT,

  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (
    status IN ('ACTIVE', 'INACTIVE')
  ),

  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT NOT NULL,
  updated_by TEXT,
  deleted_at TEXT,
  deleted_by TEXT,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),

  FOREIGN KEY (finance_tenant_id)
    REFERENCES finance_tenants(id),

  FOREIGN KEY (organization_id)
    REFERENCES finance_organizations(id),

  FOREIGN KEY (party_id)
    REFERENCES parties(id),

  FOREIGN KEY (receivable_control_account_id)
    REFERENCES finance_accounts(id),

  FOREIGN KEY (payable_control_account_id)
    REFERENCES finance_accounts(id),

  FOREIGN KEY (advance_received_account_id)
    REFERENCES finance_accounts(id),

  FOREIGN KEY (advance_paid_account_id)
    REFERENCES finance_accounts(id),

  FOREIGN KEY (deposit_account_id)
    REFERENCES finance_accounts(id),

  FOREIGN KEY (retention_receivable_account_id)
    REFERENCES finance_accounts(id),

  FOREIGN KEY (retention_payable_account_id)
    REFERENCES finance_accounts(id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_finance_party_accounting_profiles_unique
ON finance_party_accounting_profiles (
  finance_tenant_id,
  organization_id,
  party_id
)
WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_finance_party_accounting_profiles_party
ON finance_party_accounting_profiles (
  finance_tenant_id,
  organization_id,
  party_id,
  status
);

CREATE INDEX IF NOT EXISTS idx_finance_party_accounting_profiles_status
ON finance_party_accounting_profiles (
  finance_tenant_id,
  organization_id,
  status
);
