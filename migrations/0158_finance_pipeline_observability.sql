CREATE TABLE IF NOT EXISTS finance_pipeline_observability (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT,

  event_code TEXT NOT NULL,
  voucher_code TEXT,
  source_module TEXT,
  source_document_id TEXT,
  source_document_number TEXT,

  success INTEGER NOT NULL,
  started_at TEXT NOT NULL,
  finished_at TEXT NOT NULL,
  duration_ms INTEGER NOT NULL,

  failed_pipelines_json TEXT NOT NULL,
  skipped_pipelines_json TEXT NOT NULL,
  timings_json TEXT NOT NULL,
  metadata_json TEXT,

  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_finance_pipeline_observability_tenant
ON finance_pipeline_observability (
  tenant_id,
  finance_tenant_id,
  organization_id
);

CREATE INDEX IF NOT EXISTS idx_finance_pipeline_observability_source
ON finance_pipeline_observability (
  source_module,
  source_document_id
);

CREATE INDEX IF NOT EXISTS idx_finance_pipeline_observability_event
ON finance_pipeline_observability (
  event_code,
  voucher_code,
  success
);

CREATE INDEX IF NOT EXISTS idx_finance_pipeline_observability_created
ON finance_pipeline_observability (
  created_at
);