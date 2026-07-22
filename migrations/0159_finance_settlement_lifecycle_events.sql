CREATE TABLE IF NOT EXISTS finance_settlement_lifecycle_events (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT,

  settlement_id TEXT NOT NULL,

  event_type TEXT NOT NULL
    CHECK (
      event_type IN (
        'SETTLEMENT_COMPLETED',
        'SETTLEMENT_ROLLED_BACK'
      )
    ),

  source_engine TEXT,
  source_document_type TEXT,
  source_document_id TEXT,
  posting_request_id TEXT,

  metadata_json TEXT,

  created_at TEXT NOT NULL,
  created_by TEXT
);

CREATE INDEX IF NOT EXISTS idx_finance_settlement_lifecycle_events_tenant
ON finance_settlement_lifecycle_events (
  tenant_id,
  finance_tenant_id,
  organization_id
);

CREATE INDEX IF NOT EXISTS idx_finance_settlement_lifecycle_events_settlement
ON finance_settlement_lifecycle_events (
  settlement_id
);

CREATE INDEX IF NOT EXISTS idx_finance_settlement_lifecycle_events_source
ON finance_settlement_lifecycle_events (
  source_document_type,
  source_document_id
);