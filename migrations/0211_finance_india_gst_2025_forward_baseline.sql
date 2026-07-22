PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS finance_india_gst_baseline_policies (
  baseline_code TEXT PRIMARY KEY,
  jurisdiction_code TEXT NOT NULL,
  tax_regime_code TEXT NOT NULL,
  baseline_effective_from TEXT NOT NULL,
  historical_rate_policy TEXT NOT NULL,
  unsupported_service_policy TEXT NOT NULL,
  activation_reference TEXT,
  source_bundle_sha256 TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO finance_india_gst_baseline_policies (
  baseline_code,
  jurisdiction_code,
  tax_regime_code,
  baseline_effective_from,
  historical_rate_policy,
  unsupported_service_policy,
  activation_reference,
  source_bundle_sha256,
  created_at,
  updated_at
) VALUES (
  'INDIA_GST_2025_FORWARD_BASELINE',
  'IN',
  'GST',
  '2025-09-22',
  'HISTORICAL_RATE_NOT_LOADED',
  'NOT_CONFIGURED_OR_MANUAL_REVIEW',
  'Notifications 09/2025 through 19/2025 and Compensation Cess notifications 02/2025 and 03/2025',
  '093c59ee453750f9818503bb369eb8d8e5ce2972f5d7a752dc167717018ec3f8',
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
)
ON CONFLICT(baseline_code) DO UPDATE SET
  baseline_effective_from = excluded.baseline_effective_from,
  historical_rate_policy = excluded.historical_rate_policy,
  unsupported_service_policy = excluded.unsupported_service_policy,
  activation_reference = excluded.activation_reference,
  source_bundle_sha256 = excluded.source_bundle_sha256,
  updated_at = CURRENT_TIMESTAMP;
