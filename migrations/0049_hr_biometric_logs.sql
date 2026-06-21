CREATE TABLE IF NOT EXISTS hr_biometric_logs (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,

  biometric_device_id TEXT,
  employee_biometric_id TEXT,
  employee_id TEXT,

  enrollment_id TEXT NOT NULL,

  punch_time TEXT NOT NULL,
  punch_direction TEXT NOT NULL DEFAULT 'UNKNOWN',

  source_type TEXT NOT NULL DEFAULT 'MANUAL',
  source_reference TEXT,

  raw_payload TEXT,

  processing_status TEXT NOT NULL DEFAULT 'PENDING',
  processing_message TEXT,

  attendance_record_id TEXT,

  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT NOT NULL,
  updated_by TEXT,

  FOREIGN KEY (biometric_device_id)
    REFERENCES hr_biometric_devices(id),

  FOREIGN KEY (employee_biometric_id)
    REFERENCES hr_employee_biometrics(id),

  FOREIGN KEY (employee_id)
    REFERENCES hr_employees(id)
);

CREATE INDEX IF NOT EXISTS idx_hr_biometric_logs_tenant
ON hr_biometric_logs (tenant_id);

CREATE INDEX IF NOT EXISTS idx_hr_biometric_logs_device
ON hr_biometric_logs (biometric_device_id);

CREATE INDEX IF NOT EXISTS idx_hr_biometric_logs_employee
ON hr_biometric_logs (employee_id);

CREATE INDEX IF NOT EXISTS idx_hr_biometric_logs_enrollment
ON hr_biometric_logs (tenant_id, enrollment_id);

CREATE INDEX IF NOT EXISTS idx_hr_biometric_logs_punch_time
ON hr_biometric_logs (tenant_id, punch_time);

CREATE INDEX IF NOT EXISTS idx_hr_biometric_logs_processing_status
ON hr_biometric_logs (tenant_id, processing_status);