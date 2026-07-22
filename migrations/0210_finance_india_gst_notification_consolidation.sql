PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS finance_india_gst_consolidated_rules (
  rule_id TEXT PRIMARY KEY,
  notification_number TEXT NOT NULL,
  parent_notification_number TEXT,
  statutory_domain TEXT NOT NULL,
  classification_type TEXT NOT NULL,
  classification_code TEXT NOT NULL,
  description TEXT,
  rate_kind TEXT NOT NULL,
  rate_value NUMERIC,
  effective_from TEXT NOT NULL,
  effective_to TEXT,
  condition_json TEXT NOT NULL DEFAULT '{}',
  provenance_json TEXT NOT NULL DEFAULT '{}',
  review_status TEXT NOT NULL DEFAULT 'REVIEW_REQUIRED'
    CHECK (review_status IN ('REVIEW_REQUIRED','APPROVED','ACTIVATION_READY','ACTIVE','REJECTED')),
  activated_at TEXT,
  activated_by TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_gst_consolidated_rule_lookup
ON finance_india_gst_consolidated_rules(
  statutory_domain, classification_type, classification_code, effective_from
);

CREATE INDEX IF NOT EXISTS idx_gst_consolidated_rule_notification
ON finance_india_gst_consolidated_rules(notification_number, parent_notification_number);

CREATE INDEX IF NOT EXISTS idx_gst_consolidated_rule_review
ON finance_india_gst_consolidated_rules(review_status, effective_from);

CREATE TABLE IF NOT EXISTS finance_india_gst_rule_activation_batches (
  activation_batch_id TEXT PRIMARY KEY,
  batch_code TEXT NOT NULL UNIQUE,
  source_manifest_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT'
    CHECK (status IN ('DRAFT','VALIDATED','APPROVED','ACTIVE','SUPERSEDED','REJECTED')),
  record_count INTEGER NOT NULL DEFAULT 0,
  activated_at TEXT,
  activated_by TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
