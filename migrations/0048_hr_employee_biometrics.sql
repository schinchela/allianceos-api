CREATE TABLE IF NOT EXISTS hr_employee_biometrics (
    id TEXT PRIMARY KEY,

    employee_id TEXT NOT NULL,
    biometric_device_id TEXT,

    enrollment_id TEXT NOT NULL,
    card_number TEXT,

    fingerprint_enabled INTEGER NOT NULL DEFAULT 1,
    face_enabled INTEGER NOT NULL DEFAULT 0,
    card_enabled INTEGER NOT NULL DEFAULT 0,

    status TEXT NOT NULL DEFAULT 'ACTIVE',

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (employee_id)
        REFERENCES hr_employees(id),

    FOREIGN KEY (biometric_device_id)
        REFERENCES hr_biometric_devices(id)
);

CREATE INDEX IF NOT EXISTS idx_hr_employee_biometrics_employee
ON hr_employee_biometrics(employee_id);

CREATE INDEX IF NOT EXISTS idx_hr_employee_biometrics_enrollment
ON hr_employee_biometrics(enrollment_id);

CREATE INDEX IF NOT EXISTS idx_hr_employee_biometrics_device
ON hr_employee_biometrics(biometric_device_id);