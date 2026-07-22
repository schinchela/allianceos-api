PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS finance_statutory_liabilities (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,

  country_code TEXT NOT NULL,
  regime TEXT NOT NULL,
  adapter_code TEXT NOT NULL,
  jurisdiction_code TEXT,

  liability_code TEXT NOT NULL,
  liability_name TEXT NOT NULL,

  period_from TEXT NOT NULL,
  period_to TEXT NOT NULL,
  due_date TEXT NOT NULL,

  status TEXT NOT NULL DEFAULT 'OPEN'
    CHECK (
      status IN (
        'OPEN',
        'PARTIALLY_ALLOCATED',
        'ALLOCATED',
        'PAID',
        'CANCELLED',
        'REVERSED'
      )
    ),

  total_taxable_amount REAL NOT NULL DEFAULT 0,
  total_tax_amount REAL NOT NULL DEFAULT 0,
  total_interest_amount REAL NOT NULL DEFAULT 0,
  total_penalty_amount REAL NOT NULL DEFAULT 0,
  total_fee_amount REAL NOT NULL DEFAULT 0,
  total_amount REAL NOT NULL DEFAULT 0,
  allocated_amount REAL NOT NULL DEFAULT 0,
  outstanding_amount REAL NOT NULL DEFAULT 0,

  currency_code TEXT NOT NULL DEFAULT 'INR',
  metadata_json TEXT,

  source_engine TEXT,
  source_type TEXT,
  source_id TEXT,

  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT NOT NULL,
  updated_by TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_finance_statutory_liability_source
ON finance_statutory_liabilities (
  tenant_id,
  finance_tenant_id,
  organization_id,
  adapter_code,
  liability_code,
  period_from,
  period_to,
  COALESCE(source_id, '')
);

CREATE INDEX IF NOT EXISTS ix_finance_statutory_liability_registry
ON finance_statutory_liabilities (
  tenant_id,
  finance_tenant_id,
  organization_id,
  financial_year_id,
  status,
  due_date
);

CREATE INDEX IF NOT EXISTS ix_finance_statutory_liability_regime
ON finance_statutory_liabilities (
  tenant_id,
  finance_tenant_id,
  organization_id,
  country_code,
  regime,
  adapter_code
);
