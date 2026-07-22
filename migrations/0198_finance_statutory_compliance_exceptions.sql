PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS finance_statutory_exceptions (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,

  statutory_liability_id TEXT,
  settlement_instruction_id TEXT,

  exception_code TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  exception_type TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'MEDIUM'
    CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
  status TEXT NOT NULL DEFAULT 'OPEN'
    CHECK (status IN ('OPEN', 'IN_REVIEW', 'RESOLVED', 'DISMISSED')),

  due_date TEXT,
  owner_user_id TEXT,
  resolution_notes TEXT,
  resolved_at TEXT,
  resolved_by TEXT,

  source TEXT NOT NULL DEFAULT 'SYSTEM'
    CHECK (source IN ('SYSTEM', 'MANUAL', 'PROVIDER')),
  metadata_json TEXT,

  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT NOT NULL,
  updated_by TEXT,

  FOREIGN KEY (statutory_liability_id)
    REFERENCES finance_statutory_liabilities(id),
  FOREIGN KEY (settlement_instruction_id)
    REFERENCES finance_statutory_settlement_instructions(id)
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_finance_statutory_system_exception
ON finance_statutory_exceptions (
  tenant_id,
  finance_tenant_id,
  organization_id,
  exception_code,
  COALESCE(statutory_liability_id, ''),
  COALESCE(settlement_instruction_id, ''),
  source
)
WHERE source = 'SYSTEM'
  AND status IN ('OPEN', 'IN_REVIEW');

CREATE INDEX IF NOT EXISTS ix_finance_statutory_exception_registry
ON finance_statutory_exceptions (
  tenant_id,
  finance_tenant_id,
  organization_id,
  financial_year_id,
  status,
  severity,
  due_date
);
