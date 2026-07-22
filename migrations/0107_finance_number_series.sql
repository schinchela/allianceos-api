CREATE TABLE IF NOT EXISTS finance_number_series (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,

  series_code TEXT NOT NULL,
  series_name TEXT NOT NULL,
  document_type TEXT NOT NULL,

  prefix TEXT,
  suffix TEXT,
  separator TEXT NOT NULL DEFAULT '-',

  starting_number INTEGER NOT NULL DEFAULT 1,
  current_number INTEGER NOT NULL DEFAULT 1,
  increment_by INTEGER NOT NULL DEFAULT 1,
  padding_length INTEGER NOT NULL DEFAULT 6,

  reset_policy TEXT NOT NULL DEFAULT 'FINANCIAL_YEAR',
  financial_year_id TEXT,

  allow_manual_override INTEGER NOT NULL DEFAULT 0,
  is_default INTEGER NOT NULL DEFAULT 0,
  is_system INTEGER NOT NULL DEFAULT 0,

  status TEXT NOT NULL DEFAULT 'ACTIVE',
  sequence_number INTEGER NOT NULL DEFAULT 0,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by TEXT,

  UNIQUE (finance_tenant_id, organization_id, series_code),

  FOREIGN KEY (finance_tenant_id)
    REFERENCES finance_tenants(id),

  FOREIGN KEY (organization_id)
    REFERENCES finance_organizations(id),

  FOREIGN KEY (financial_year_id)
    REFERENCES finance_financial_years(id)
);

CREATE INDEX IF NOT EXISTS idx_finance_number_series_tenant_org
ON finance_number_series (finance_tenant_id, organization_id);

CREATE INDEX IF NOT EXISTS idx_finance_number_series_document_type
ON finance_number_series (finance_tenant_id, organization_id, document_type);

CREATE INDEX IF NOT EXISTS idx_finance_number_series_status
ON finance_number_series (finance_tenant_id, organization_id, status);

CREATE INDEX IF NOT EXISTS idx_finance_number_series_default
ON finance_number_series (finance_tenant_id, organization_id, document_type, is_default);