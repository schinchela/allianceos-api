PRAGMA foreign_keys = ON;

DROP TABLE IF EXISTS finance_initialization_runs;
DROP TABLE IF EXISTS finance_number_series;
DROP TABLE IF EXISTS finance_voucher_types;

CREATE TABLE finance_voucher_types (
  id TEXT PRIMARY KEY,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,

  voucher_code TEXT NOT NULL,
  voucher_name TEXT NOT NULL,
  voucher_category TEXT NOT NULL CHECK (
    voucher_category IN (
      'JOURNAL',
      'PAYMENT',
      'RECEIPT',
      'CONTRA',
      'SALES',
      'PURCHASE',
      'DEBIT_NOTE',
      'CREDIT_NOTE',
      'OPENING',
      'CLOSING'
    )
  ),

  default_prefix TEXT NOT NULL,
  affects_cash_bank INTEGER NOT NULL DEFAULT 0,
  affects_party INTEGER NOT NULL DEFAULT 0,
  affects_inventory INTEGER NOT NULL DEFAULT 0,
  affects_tax INTEGER NOT NULL DEFAULT 0,

  posting_allowed INTEGER NOT NULL DEFAULT 1,
  approval_required INTEGER NOT NULL DEFAULT 0,
  auto_numbering INTEGER NOT NULL DEFAULT 1,
  allow_manual_number INTEGER NOT NULL DEFAULT 0,
  is_system INTEGER NOT NULL DEFAULT 0,

  display_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE')),

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by TEXT,
  deleted_at TEXT,
  deleted_by TEXT,
  version INTEGER NOT NULL DEFAULT 1,

  FOREIGN KEY (finance_tenant_id) REFERENCES finance_tenants(id),
  FOREIGN KEY (organization_id) REFERENCES finance_organizations(id)
);

CREATE UNIQUE INDEX idx_finance_voucher_types_unique_code
ON finance_voucher_types (
  finance_tenant_id,
  organization_id,
  voucher_code
)
WHERE deleted_at IS NULL;

CREATE INDEX idx_finance_voucher_types_tenant_org
ON finance_voucher_types (
  finance_tenant_id,
  organization_id
);

CREATE TABLE finance_number_series (
  id TEXT PRIMARY KEY,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  voucher_type_id TEXT NOT NULL,

  series_code TEXT NOT NULL,
  prefix TEXT NOT NULL,
  suffix TEXT,
  separator TEXT NOT NULL DEFAULT '-',
  next_number INTEGER NOT NULL DEFAULT 1,
  padding INTEGER NOT NULL DEFAULT 6,
  reset_policy TEXT NOT NULL DEFAULT 'FINANCIAL_YEAR' CHECK (
    reset_policy IN ('NEVER', 'FINANCIAL_YEAR', 'CALENDAR_YEAR', 'MONTHLY')
  ),

  allow_manual_override INTEGER NOT NULL DEFAULT 0,
  is_default INTEGER NOT NULL DEFAULT 1,
  is_system INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE')),

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by TEXT,
  deleted_at TEXT,
  deleted_by TEXT,
  version INTEGER NOT NULL DEFAULT 1,

  FOREIGN KEY (finance_tenant_id) REFERENCES finance_tenants(id),
  FOREIGN KEY (organization_id) REFERENCES finance_organizations(id),
  FOREIGN KEY (voucher_type_id) REFERENCES finance_voucher_types(id)
);

CREATE UNIQUE INDEX idx_finance_number_series_unique_code
ON finance_number_series (
  finance_tenant_id,
  organization_id,
  series_code
)
WHERE deleted_at IS NULL;

CREATE INDEX idx_finance_number_series_voucher_type
ON finance_number_series (
  finance_tenant_id,
  organization_id,
  voucher_type_id
);

CREATE TABLE finance_initialization_runs (
  id TEXT PRIMARY KEY,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,

  run_type TEXT NOT NULL CHECK (
    run_type IN ('FULL', 'CHART_OF_ACCOUNTS', 'VOUCHER_TYPES', 'NUMBER_SERIES')
  ),
  status TEXT NOT NULL CHECK (
    status IN ('STARTED', 'COMPLETED', 'FAILED')
  ),

  started_at TEXT NOT NULL,
  completed_at TEXT,
  error_message TEXT,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by TEXT,
  version INTEGER NOT NULL DEFAULT 1,

  FOREIGN KEY (finance_tenant_id) REFERENCES finance_tenants(id),
  FOREIGN KEY (organization_id) REFERENCES finance_organizations(id)
);

CREATE INDEX idx_finance_initialization_runs_org
ON finance_initialization_runs (
  finance_tenant_id,
  organization_id,
  started_at
);