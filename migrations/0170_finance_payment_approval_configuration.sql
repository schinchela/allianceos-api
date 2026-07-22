PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS finance_payment_approval_configs (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 0,
  threshold_amount REAL NOT NULL DEFAULT 0,
  currency_code TEXT NOT NULL DEFAULT 'INR',
  applicable_payment_types_json TEXT NOT NULL DEFAULT '["PAYMENT_VOUCHER","PURCHASE_PAYMENT"]',
  approval_policy_code TEXT,
  effective_from TEXT,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  created_by TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_by TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  UNIQUE (finance_tenant_id, organization_id)
);

CREATE INDEX IF NOT EXISTS idx_finance_payment_approval_configs_scope
  ON finance_payment_approval_configs (
    tenant_id,
    finance_tenant_id,
    organization_id,
    status
  );

CREATE TABLE IF NOT EXISTS finance_payment_approval_links (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  payment_type TEXT NOT NULL,
  payment_id TEXT NOT NULL,
  amount REAL NOT NULL,
  currency_code TEXT NOT NULL,
  approval_request_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  created_by TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_by TEXT,
  UNIQUE (
    finance_tenant_id,
    organization_id,
    payment_type,
    payment_id
  )
);

CREATE INDEX IF NOT EXISTS idx_finance_payment_approval_links_request
  ON finance_payment_approval_links (
    tenant_id,
    approval_request_id
  );

CREATE INDEX IF NOT EXISTS idx_finance_payment_approval_links_payment
  ON finance_payment_approval_links (
    finance_tenant_id,
    organization_id,
    payment_type,
    payment_id
  );
