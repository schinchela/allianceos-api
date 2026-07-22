CREATE TABLE IF NOT EXISTS finance_settlement_tolerance_rules (
  id TEXT PRIMARY KEY,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  direction TEXT NOT NULL CHECK (direction IN ('UNDERPAYMENT','OVERPAYMENT','BOTH')),
  threshold_basis TEXT NOT NULL CHECK (threshold_basis IN ('ABSOLUTE','PERCENTAGE','BOTH')),
  amount_tolerance REAL,
  percentage_tolerance REAL,
  party_applicability TEXT NOT NULL CHECK (party_applicability IN ('CUSTOMER','SUPPLIER','BOTH')),
  allowed_transaction_types_json TEXT,
  currency_id TEXT,
  auto_write_off_allowed INTEGER NOT NULL DEFAULT 0 CHECK (auto_write_off_allowed IN (0,1)),
  write_off_account_id TEXT,
  approval_required INTEGER NOT NULL DEFAULT 0 CHECK (approval_required IN (0,1)),
  approval_threshold_amount REAL,
  minimum_document_amount REAL,
  maximum_document_amount REAL,
  priority INTEGER NOT NULL DEFAULT 100,
  effective_from TEXT,
  effective_to TEXT,
  metadata_json TEXT,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','INACTIVE')),
  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT NOT NULL,
  updated_by TEXT,
  deleted_at TEXT,
  deleted_by TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (finance_tenant_id) REFERENCES finance_tenants(id),
  FOREIGN KEY (organization_id) REFERENCES finance_organizations(id),
  FOREIGN KEY (currency_id) REFERENCES finance_currencies(id),
  FOREIGN KEY (write_off_account_id) REFERENCES finance_accounts(id)
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_finance_settlement_tolerance_rules_code
ON finance_settlement_tolerance_rules(finance_tenant_id, organization_id, code)
WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS ix_finance_settlement_tolerance_rules_lookup
ON finance_settlement_tolerance_rules(finance_tenant_id, organization_id, status, priority, effective_from, effective_to)
WHERE deleted_at IS NULL;
