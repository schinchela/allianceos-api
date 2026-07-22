PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS finance_transaction_action_registry (
  id TEXT PRIMARY KEY,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  transaction_type TEXT NOT NULL,
  document_id TEXT NOT NULL,
  action_type TEXT NOT NULL CHECK (
    action_type IN ('POST','CANCEL','REVERSE')
  ),
  idempotency_key TEXT NOT NULL,
  reason_code_id TEXT,
  remarks TEXT,
  status TEXT NOT NULL DEFAULT 'STARTED' CHECK (
    status IN ('STARTED','COMPLETED','FAILED')
  ),
  result_reference TEXT,
  failure_message TEXT,
  started_at TEXT NOT NULL,
  started_by TEXT,
  completed_at TEXT,
  completed_by TEXT,
  FOREIGN KEY (finance_tenant_id)
    REFERENCES finance_tenants(id),
  FOREIGN KEY (organization_id)
    REFERENCES finance_organizations(id),
  FOREIGN KEY (reason_code_id)
    REFERENCES finance_reason_codes(id)
);

CREATE UNIQUE INDEX IF NOT EXISTS
  ux_finance_transaction_action_idempotency
ON finance_transaction_action_registry (
  finance_tenant_id,
  organization_id,
  idempotency_key
);

CREATE INDEX IF NOT EXISTS
  ix_finance_transaction_action_document
ON finance_transaction_action_registry (
  finance_tenant_id,
  organization_id,
  transaction_type,
  document_id,
  action_type,
  status
);
