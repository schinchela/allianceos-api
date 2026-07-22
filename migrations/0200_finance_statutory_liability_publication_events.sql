PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS finance_statutory_liability_events (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  statutory_liability_id TEXT NOT NULL,

  event_type TEXT NOT NULL
    CHECK (
      event_type IN (
        'PUBLISHED',
        'REPUBLISHED',
        'UPDATED',
        'CANCELLED',
        'REVERSED'
      )
    ),

  source_engine TEXT,
  source_type TEXT,
  source_id TEXT,
  source_version TEXT,

  previous_amount REAL,
  current_amount REAL,
  previous_due_date TEXT,
  current_due_date TEXT,

  payload_json TEXT,
  created_at TEXT NOT NULL,
  created_by TEXT,

  FOREIGN KEY (statutory_liability_id)
    REFERENCES finance_statutory_liabilities(id)
);

CREATE INDEX IF NOT EXISTS ix_finance_statutory_liability_events
ON finance_statutory_liability_events (
  tenant_id,
  finance_tenant_id,
  organization_id,
  statutory_liability_id,
  created_at
);
