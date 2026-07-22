PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS finance_statutory_settlement_events (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  settlement_instruction_id TEXT NOT NULL,

  event_type TEXT NOT NULL,
  from_status TEXT,
  to_status TEXT,
  reference_number TEXT,
  remarks TEXT,
  payload_json TEXT,

  created_at TEXT NOT NULL,
  created_by TEXT,

  FOREIGN KEY (settlement_instruction_id)
    REFERENCES finance_statutory_settlement_instructions(id)
);

CREATE INDEX IF NOT EXISTS ix_finance_statutory_settlement_events
ON finance_statutory_settlement_events (
  tenant_id,
  finance_tenant_id,
  organization_id,
  settlement_instruction_id,
  created_at
);
