CREATE TABLE IF NOT EXISTS finance_workspace_preferences (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  user_id TEXT NOT NULL,

  active_financial_year_id TEXT,
  active_accounting_period_id TEXT,

  default_currency TEXT,
  default_branch_id TEXT,
  default_cost_center_id TEXT,
  default_project_id TEXT,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

  UNIQUE(tenant_id, finance_tenant_id, organization_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_finance_workspace_preferences_context
ON finance_workspace_preferences (
  tenant_id,
  finance_tenant_id,
  organization_id,
  user_id
);