CREATE TABLE IF NOT EXISTS hr_attendance_audit (
    id TEXT PRIMARY KEY,

    association_id TEXT NOT NULL,

    attendance_record_id TEXT,
    attendance_correction_id TEXT,

    employee_id TEXT NOT NULL,

    action_type TEXT NOT NULL,

    old_value TEXT,
    new_value TEXT,

    remarks TEXT,

    actor_id TEXT,

    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_hr_attendance_audit_association
ON hr_attendance_audit (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_attendance_audit_employee
ON hr_attendance_audit (employee_id);

CREATE INDEX IF NOT EXISTS idx_hr_attendance_audit_record
ON hr_attendance_audit (attendance_record_id);

CREATE INDEX IF NOT EXISTS idx_hr_attendance_audit_correction
ON hr_attendance_audit (attendance_correction_id);