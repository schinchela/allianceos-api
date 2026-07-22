-- AllianceOS Finance
-- Voucher Framework execution context and Opening Balance hardening
PRAGMA foreign_keys = ON;

ALTER TABLE finance_opening_balance_batches ADD COLUMN opening_date TEXT;
ALTER TABLE finance_opening_balance_lines ADD COLUMN party_id TEXT;
CREATE INDEX IF NOT EXISTS idx_fin_ob_lines_party ON finance_opening_balance_lines(party_id);

CREATE TABLE IF NOT EXISTS finance_voucher_pipeline_executions (
  id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL, finance_tenant_id TEXT NOT NULL, organization_id TEXT NOT NULL,
  event_code TEXT NOT NULL, source_document_id TEXT, idempotency_key TEXT NOT NULL, correlation_id TEXT NOT NULL,
  execution_mode TEXT NOT NULL CHECK(execution_mode IN ('PREVIEW','EXECUTE')),
  status TEXT NOT NULL CHECK(status IN ('STARTED','SUCCEEDED','FAILED')), result_json TEXT,
  started_at TEXT NOT NULL, finished_at TEXT, created_by TEXT,
  UNIQUE(finance_tenant_id, organization_id, idempotency_key)
);
CREATE INDEX IF NOT EXISTS idx_fin_voucher_pipeline_corr ON finance_voucher_pipeline_executions(correlation_id);
