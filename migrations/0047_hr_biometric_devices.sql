CREATE TABLE IF NOT EXISTS hr_biometric_devices (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,

  device_name TEXT NOT NULL,
  device_code TEXT NOT NULL,
  device_type TEXT NOT NULL,
  vendor TEXT NOT NULL,

  connection_mode TEXT NOT NULL DEFAULT 'MANUAL',
  ip_address TEXT,
  port INTEGER,
  api_url TEXT,
  api_key TEXT,

  location TEXT,
  serial_number TEXT,
  firmware_version TEXT,

  status TEXT NOT NULL DEFAULT 'ACTIVE',

  last_sync_at TEXT,
  notes TEXT,

  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT NOT NULL,
  updated_by TEXT,
  deleted_at TEXT,
  deleted_by TEXT,

  UNIQUE (tenant_id, device_code)
);

CREATE INDEX IF NOT EXISTS idx_hr_biometric_devices_tenant
ON hr_biometric_devices (tenant_id);

CREATE INDEX IF NOT EXISTS idx_hr_biometric_devices_status
ON hr_biometric_devices (tenant_id, status);

CREATE INDEX IF NOT EXISTS idx_hr_biometric_devices_vendor
ON hr_biometric_devices (tenant_id, vendor);