PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS finance_audit_statement_sets (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,
  engagement_id TEXT,
  version_number INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT'
    CHECK (
      status IN (
        'DRAFT',
        'AUDITED',
        'FINALIZED',
        'SUPERSEDED'
      )
    ),
  statement_codes_json TEXT NOT NULL,
  snapshot_json TEXT NOT NULL,
  snapshot_checksum TEXT NOT NULL,
  audit_conclusion TEXT,
  audited_by TEXT,
  audited_at TEXT,
  finalized_by TEXT,
  finalized_at TEXT,
  created_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_finance_audit_statement_set_version
ON finance_audit_statement_sets (
  tenant_id,
  finance_tenant_id,
  organization_id,
  financial_year_id,
  version_number
);

CREATE INDEX IF NOT EXISTS ix_finance_audit_statement_set_status
ON finance_audit_statement_sets (
  tenant_id,
  finance_tenant_id,
  organization_id,
  financial_year_id,
  status,
  updated_at DESC
);
