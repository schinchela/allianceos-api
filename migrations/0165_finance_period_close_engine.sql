CREATE TABLE IF NOT EXISTS finance_period_locks (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,

  scope TEXT NOT NULL,
  period_code TEXT NOT NULL,
  from_date TEXT NOT NULL,
  to_date TEXT NOT NULL,

  status TEXT NOT NULL DEFAULT 'ACTIVE',
  reason TEXT,
  metadata_json TEXT,

  created_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  released_by TEXT,
  released_at TEXT,

  voided_by TEXT,
  voided_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_finance_period_locks_tenant
ON finance_period_locks (
  tenant_id,
  finance_tenant_id,
  organization_id
);

CREATE INDEX IF NOT EXISTS idx_finance_period_locks_financial_year
ON finance_period_locks (
  tenant_id,
  finance_tenant_id,
  organization_id,
  financial_year_id
);

CREATE INDEX IF NOT EXISTS idx_finance_period_locks_status
ON finance_period_locks (
  tenant_id,
  finance_tenant_id,
  organization_id,
  status
);

CREATE INDEX IF NOT EXISTS idx_finance_period_locks_period_range
ON finance_period_locks (
  tenant_id,
  finance_tenant_id,
  organization_id,
  financial_year_id,
  from_date,
  to_date
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_finance_period_locks_active_period
ON finance_period_locks (
  tenant_id,
  finance_tenant_id,
  organization_id,
  financial_year_id,
  scope,
  period_code
)
WHERE status = 'ACTIVE';

CREATE TABLE IF NOT EXISTS finance_period_lock_audit (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,

  period_lock_id TEXT NOT NULL,
  action TEXT NOT NULL,
  from_status TEXT,
  to_status TEXT NOT NULL,

  reason TEXT,
  metadata_json TEXT,

  performed_by TEXT,
  performed_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_finance_period_lock_audit_lock
ON finance_period_lock_audit (
  tenant_id,
  finance_tenant_id,
  organization_id,
  period_lock_id
);

CREATE INDEX IF NOT EXISTS idx_finance_period_lock_audit_financial_year
ON finance_period_lock_audit (
  tenant_id,
  finance_tenant_id,
  organization_id,
  financial_year_id
);

CREATE INDEX IF NOT EXISTS idx_finance_period_lock_audit_action
ON finance_period_lock_audit (
  tenant_id,
  finance_tenant_id,
  organization_id,
  action
);