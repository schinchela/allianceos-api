CREATE TABLE IF NOT EXISTS hr_biometric_sync_history (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,

  biometric_device_id TEXT,

  sync_type TEXT NOT NULL DEFAULT 'MANUAL',
  source_type TEXT NOT NULL DEFAULT 'MANUAL',
  source_reference TEXT,

  started_at TEXT NOT NULL,
  completed_at TEXT,

  status TEXT NOT NULL DEFAULT 'RUNNING',

  total_records INTEGER NOT NULL DEFAULT 0,
  imported_records INTEGER NOT NULL DEFAULT 0,
  duplicate_records INTEGER NOT NULL DEFAULT 0,
  error_records INTEGER NOT NULL DEFAULT 0,
  ignored_records INTEGER NOT NULL DEFAULT 0,

  processing_message TEXT,
  error_details TEXT,

  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT NOT NULL,
  updated_by TEXT,

  FOREIGN KEY (biometric_device_id)
    REFERENCES hr_biometric_devices(id)
);

CREATE INDEX IF NOT EXISTS idx_hr_biometric_sync_history_tenant
ON hr_biometric_sync_history (tenant_id);

CREATE INDEX IF NOT EXISTS idx_hr_biometric_sync_history_device
ON hr_biometric_sync_history (biometric_device_id);

CREATE INDEX IF NOT EXISTS idx_hr_biometric_sync_history_status
ON hr_biometric_sync_history (tenant_id, status);

CREATE INDEX IF NOT EXISTS idx_hr_biometric_sync_history_started
ON hr_biometric_sync_history (tenant_id, started_at);