PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS finance_analytics_insights (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,

  insight_code TEXT NOT NULL,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  explanation TEXT NOT NULL,

  severity TEXT NOT NULL
    CHECK (severity IN ('INFO', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
  confidence REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'OPEN'
    CHECK (status IN ('OPEN', 'ACKNOWLEDGED', 'RESOLVED', 'DISMISSED')),

  metric_value REAL,
  comparison_value REAL,
  variance_value REAL,
  variance_percent REAL,
  currency_code TEXT,

  evidence_json TEXT NOT NULL,
  generated_at TEXT NOT NULL,
  acknowledged_at TEXT,
  acknowledged_by TEXT,
  resolved_at TEXT,
  resolved_by TEXT,
  resolution_notes TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_finance_analytics_insight_code
ON finance_analytics_insights (
  tenant_id,
  finance_tenant_id,
  organization_id,
  financial_year_id,
  insight_code
);

CREATE INDEX IF NOT EXISTS ix_finance_analytics_insight_registry
ON finance_analytics_insights (
  tenant_id,
  finance_tenant_id,
  organization_id,
  financial_year_id,
  status,
  severity,
  generated_at
);
