PRAGMA foreign_keys = OFF;

CREATE TABLE finance_india_gst_rate_activations_new (
  activation_id TEXT PRIMARY KEY,
  activation_status TEXT NOT NULL CHECK (
    activation_status IN ('IMPORTING','ACTIVE','SUPERSEDED','ROLLED_BACK','FAILED')
  ),
  activated_at TEXT NOT NULL,
  activated_by_operator_id TEXT NOT NULL,
  activated_by_operator_name TEXT,
  activation_reason TEXT NOT NULL,
  activation_reference TEXT,
  source_activation_candidate_id TEXT NOT NULL UNIQUE,
  source_review_queue_id TEXT NOT NULL,
  source_staging_dataset_id TEXT NOT NULL,
  source_dataset_id TEXT NOT NULL,
  source_version TEXT NOT NULL,
  law_version TEXT NOT NULL,
  effective_from TEXT NOT NULL,
  record_count INTEGER NOT NULL CHECK (record_count >= 0),
  automatically_ready_count INTEGER NOT NULL CHECK (automatically_ready_count >= 0),
  manually_approved_count INTEGER NOT NULL CHECK (manually_approved_count >= 0),
  records_checksum_sha256 TEXT NOT NULL,
  candidate_checksum_sha256 TEXT NOT NULL,
  supersedes_activation_id TEXT,
  superseded_by_activation_id TEXT,
  superseded_at TEXT,
  rolled_back_at TEXT,
  rolled_back_by_operator_id TEXT,
  rolled_back_by_operator_name TEXT,
  rollback_reason TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

INSERT INTO finance_india_gst_rate_activations_new
SELECT * FROM finance_india_gst_rate_activations;

DROP TABLE finance_india_gst_rate_activations;
ALTER TABLE finance_india_gst_rate_activations_new RENAME TO finance_india_gst_rate_activations;

CREATE INDEX IF NOT EXISTS idx_finance_india_gst_rate_activations_status
ON finance_india_gst_rate_activations (activation_status);
CREATE INDEX IF NOT EXISTS idx_finance_india_gst_rate_activations_effective_from
ON finance_india_gst_rate_activations (effective_from);

PRAGMA foreign_keys = ON;
