PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS finance_india_gst_rate_activations (
  activation_id TEXT PRIMARY KEY,
  activation_status TEXT NOT NULL
    CHECK (
      activation_status IN (
        'ACTIVE',
        'SUPERSEDED',
        'ROLLED_BACK'
      )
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
  record_count INTEGER NOT NULL
    CHECK (record_count >= 0),
  automatically_ready_count INTEGER NOT NULL
    CHECK (automatically_ready_count >= 0),
  manually_approved_count INTEGER NOT NULL
    CHECK (manually_approved_count >= 0),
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
  updated_at TEXT NOT NULL,
  FOREIGN KEY (
    supersedes_activation_id
  ) REFERENCES finance_india_gst_rate_activations (
    activation_id
  ),
  FOREIGN KEY (
    superseded_by_activation_id
  ) REFERENCES finance_india_gst_rate_activations (
    activation_id
  )
);

CREATE INDEX IF NOT EXISTS
  idx_finance_india_gst_rate_activations_status
ON finance_india_gst_rate_activations (
  activation_status
);

CREATE INDEX IF NOT EXISTS
  idx_finance_india_gst_rate_activations_effective_from
ON finance_india_gst_rate_activations (
  effective_from
);

CREATE TABLE IF NOT EXISTS finance_india_gst_rate_active_version (
  singleton_id INTEGER PRIMARY KEY
    CHECK (singleton_id = 1),
  activation_id TEXT NOT NULL UNIQUE,
  activated_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (
    activation_id
  ) REFERENCES finance_india_gst_rate_activations (
    activation_id
  )
);

CREATE TABLE IF NOT EXISTS finance_india_gst_rate_records (
  activation_id TEXT NOT NULL,
  record_sequence INTEGER NOT NULL,
  staging_record_id TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  source_record_id TEXT NOT NULL,
  source_dataset_id TEXT NOT NULL,
  source_version TEXT NOT NULL,
  law_version TEXT NOT NULL,

  classification_system TEXT NOT NULL,
  classification_code TEXT NOT NULL,
  classification_id TEXT,
  match_scope TEXT NOT NULL,

  rate_entry_type TEXT NOT NULL,
  taxability TEXT NOT NULL,
  total_gst_rate REAL NOT NULL,
  cgst_rate REAL,
  sgst_rate REAL,
  igst_rate REAL,
  utgst_rate REAL,

  cess_rate REAL,
  cess_amount REAL,
  cess_unit_code TEXT,
  cess_calculation_basis TEXT,

  reverse_charge_applicable INTEGER NOT NULL
    CHECK (
      reverse_charge_applicable IN (0, 1)
    ),
  reverse_charge_category TEXT,
  input_tax_credit_allowed INTEGER
    CHECK (
      input_tax_credit_allowed IS NULL
      OR input_tax_credit_allowed IN (0, 1)
    ),

  schedule_code TEXT,
  schedule_name TEXT,

  notification_number TEXT NOT NULL,
  notification_date TEXT,
  notification_serial_number TEXT,
  notification_entry_description TEXT,

  condition_expression_json TEXT,
  required_conditions_json TEXT,
  excluded_conditions_json TEXT,

  explanation TEXT,
  effective_from TEXT,
  effective_to TEXT,
  source_note TEXT,

  automatic_activation_allowed INTEGER NOT NULL
    CHECK (
      automatic_activation_allowed IN (0, 1)
    ),
  original_staging_status TEXT NOT NULL,
  quarantine_reasons_json TEXT NOT NULL,

  metadata_json TEXT NOT NULL,
  record_json TEXT NOT NULL,

  created_at TEXT NOT NULL,

  PRIMARY KEY (
    activation_id,
    record_sequence
  ),
  UNIQUE (
    activation_id,
    idempotency_key
  ),
  FOREIGN KEY (
    activation_id
  ) REFERENCES finance_india_gst_rate_activations (
    activation_id
  ) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS
  idx_finance_india_gst_rate_records_classification
ON finance_india_gst_rate_records (
  activation_id,
  classification_system,
  classification_code,
  match_scope
);

CREATE INDEX IF NOT EXISTS
  idx_finance_india_gst_rate_records_notification
ON finance_india_gst_rate_records (
  activation_id,
  notification_number,
  notification_serial_number
);

CREATE INDEX IF NOT EXISTS
  idx_finance_india_gst_rate_records_effective_period
ON finance_india_gst_rate_records (
  activation_id,
  effective_from,
  effective_to
);

CREATE INDEX IF NOT EXISTS
  idx_finance_india_gst_rate_records_source_record
ON finance_india_gst_rate_records (
  activation_id,
  source_record_id
);

CREATE TABLE IF NOT EXISTS finance_india_gst_rate_activation_audit (
  audit_id TEXT PRIMARY KEY,
  activation_id TEXT NOT NULL,
  event_type TEXT NOT NULL
    CHECK (
      event_type IN (
        'ACTIVATED',
        'SUPERSEDED',
        'ROLLED_BACK',
        'RESTORED'
      )
    ),
  event_at TEXT NOT NULL,
  operator_id TEXT NOT NULL,
  operator_name TEXT,
  reason TEXT NOT NULL,
  reference TEXT,
  related_activation_id TEXT,
  details_json TEXT NOT NULL,
  FOREIGN KEY (
    activation_id
  ) REFERENCES finance_india_gst_rate_activations (
    activation_id
  ),
  FOREIGN KEY (
    related_activation_id
  ) REFERENCES finance_india_gst_rate_activations (
    activation_id
  )
);

CREATE INDEX IF NOT EXISTS
  idx_finance_india_gst_rate_activation_audit_activation
ON finance_india_gst_rate_activation_audit (
  activation_id,
  event_at
);
