-- =========================================================
-- 0087_hr_development_plans.sql
-- AllianceOS HRM - Development Plans
-- =========================================================

CREATE TABLE IF NOT EXISTS hr_development_plans (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  employee_id TEXT NOT NULL,
  cycle_id TEXT,

  hr_review_id TEXT,
  calibration_id TEXT,

  development_area TEXT NOT NULL,
  target_skill TEXT,

  current_level INTEGER DEFAULT 1,
  target_level INTEGER DEFAULT 3,

  recommended_training_id TEXT,

  target_completion_date TEXT,
  actual_completion_date TEXT,

  status TEXT NOT NULL DEFAULT 'OPEN',

  manager_comments TEXT,
  hr_comments TEXT,
  employee_comments TEXT,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_hr_development_plans_assoc
ON hr_development_plans (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_development_plans_employee
ON hr_development_plans (association_id, employee_id);

CREATE INDEX IF NOT EXISTS idx_hr_development_plans_cycle
ON hr_development_plans (association_id, cycle_id);

CREATE INDEX IF NOT EXISTS idx_hr_development_plans_status
ON hr_development_plans (association_id, status);