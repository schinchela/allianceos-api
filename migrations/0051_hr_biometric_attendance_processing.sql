CREATE INDEX IF NOT EXISTS idx_hr_attendance_records_employee_date
ON hr_attendance_records (association_id, employee_id, attendance_date);

CREATE INDEX IF NOT EXISTS idx_hr_biometric_logs_attendance_record
ON hr_biometric_logs (attendance_record_id);

CREATE INDEX IF NOT EXISTS idx_hr_biometric_logs_process_ready
ON hr_biometric_logs (tenant_id, processing_status, employee_id, punch_time);