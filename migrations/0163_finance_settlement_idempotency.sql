CREATE TABLE IF NOT EXISTS finance_settlement_idempotency_keys (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,

  endpoint TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,

  request_hash TEXT,
  status TEXT NOT NULL
    CHECK (
      status IN (
        'RESERVED',
        'COMPLETED',
        'FAILED'
      )
    ),

  response_json TEXT,
  error_json TEXT,

  expires_at TEXT,

  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT NOT NULL,
  updated_by TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_finance_settlement_idempotency_unique
ON finance_settlement_idempotency_keys (
  tenant_id,
  finance_tenant_id,
  organization_id,
  endpoint,
  idempotency_key
);

CREATE INDEX IF NOT EXISTS idx_finance_settlement_idempotency_status
ON finance_settlement_idempotency_keys (
  status
);

CREATE INDEX IF NOT EXISTS idx_finance_settlement_idempotency_expires
ON finance_settlement_idempotency_keys (
  expires_at
);