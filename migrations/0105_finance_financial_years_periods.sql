CREATE TABLE IF NOT EXISTS finance_financial_years (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,

  year_code TEXT NOT NULL,
  year_name TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,

  status TEXT NOT NULL DEFAULT 'DRAFT',
  is_current INTEGER NOT NULL DEFAULT 0,
  is_locked INTEGER NOT NULL DEFAULT 0,
  closed_at TEXT,
  closed_by TEXT,

  notes TEXT,

  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT NOT NULL,
  updated_by TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_finance_financial_years_unique
ON finance_financial_years (tenant_id, finance_tenant_id, organization_id, year_code);

CREATE INDEX IF NOT EXISTS idx_finance_financial_years_org_status
ON finance_financial_years (tenant_id, finance_tenant_id, organization_id, status);

CREATE INDEX IF NOT EXISTS idx_finance_financial_years_current
ON finance_financial_years (tenant_id, finance_tenant_id, organization_id, is_current);

CREATE TABLE IF NOT EXISTS finance_accounting_periods (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,

  period_code TEXT NOT NULL,
  period_name TEXT NOT NULL,
  period_type TEXT NOT NULL DEFAULT 'MONTH',
  period_number INTEGER NOT NULL,
  quarter_number INTEGER,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,

  status TEXT NOT NULL DEFAULT 'OPEN',
  is_locked INTEGER NOT NULL DEFAULT 0,
  is_adjustment_period INTEGER NOT NULL DEFAULT 0,

  closed_at TEXT,
  closed_by TEXT,
  locked_at TEXT,
  locked_by TEXT,

  notes TEXT,

  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT NOT NULL,
  updated_by TEXT,

  FOREIGN KEY (financial_year_id) REFERENCES finance_financial_years(id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_finance_accounting_periods_unique
ON finance_accounting_periods (tenant_id, finance_tenant_id, organization_id, financial_year_id, period_code);

CREATE INDEX IF NOT EXISTS idx_finance_accounting_periods_year
ON finance_accounting_periods (tenant_id, finance_tenant_id, organization_id, financial_year_id);

CREATE INDEX IF NOT EXISTS idx_finance_accounting_periods_status
ON finance_accounting_periods (tenant_id, finance_tenant_id, organization_id, status);

CREATE INDEX IF NOT EXISTS idx_finance_accounting_periods_dates
ON finance_accounting_periods (tenant_id, finance_tenant_id, organization_id, start_date, end_date);