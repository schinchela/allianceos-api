-- =========================================================
-- 0086_hr_performance_calibration.sql
-- AllianceOS HRM - Performance Calibration
-- =========================================================

CREATE TABLE IF NOT EXISTS hr_performance_calibrations (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  cycle_id TEXT NOT NULL,
  employee_id TEXT NOT NULL,

  manager_review_id TEXT,
  hr_review_id TEXT,

  manager_score REAL DEFAULT 0,
  manager_rating TEXT,

  hr_score REAL DEFAULT 0,
  hr_rating TEXT,

  calibrated_score REAL DEFAULT 0,
  calibrated_rating TEXT,

  calibration_reason TEXT,
  calibration_comments TEXT,

  approved_by TEXT,
  approved_at TEXT,

  status TEXT NOT NULL DEFAULT 'DRAFT',

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_hr_performance_calibrations_assoc
ON hr_performance_calibrations (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_performance_calibrations_cycle
ON hr_performance_calibrations (association_id, cycle_id);

CREATE INDEX IF NOT EXISTS idx_hr_performance_calibrations_employee
ON hr_performance_calibrations (association_id, employee_id);

CREATE INDEX IF NOT EXISTS idx_hr_performance_calibrations_status
ON hr_performance_calibrations (association_id, status);