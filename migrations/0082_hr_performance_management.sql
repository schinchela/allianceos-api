-- =========================================================
-- 0082_hr_performance_management.sql
-- AllianceOS HRM - Performance Management Foundation
-- =========================================================

CREATE TABLE IF NOT EXISTS hr_performance_cycles (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  cycle_name TEXT NOT NULL,
  cycle_code TEXT,
  cycle_type TEXT NOT NULL DEFAULT 'ANNUAL',
  description TEXT,

  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,

  self_appraisal_start_date TEXT,
  self_appraisal_end_date TEXT,
  manager_review_start_date TEXT,
  manager_review_end_date TEXT,
  hr_review_start_date TEXT,
  hr_review_end_date TEXT,

  status TEXT NOT NULL DEFAULT 'DRAFT',

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_hr_performance_cycles_assoc
ON hr_performance_cycles (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_performance_cycles_status
ON hr_performance_cycles (association_id, status);

-- =========================================================
-- KRA MASTER
-- =========================================================

CREATE TABLE IF NOT EXISTS hr_kras (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  kra_code TEXT,
  kra_name TEXT NOT NULL,
  description TEXT,
  department_id TEXT,

  default_weight REAL NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_hr_kras_assoc
ON hr_kras (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_kras_active
ON hr_kras (association_id, is_active);

-- =========================================================
-- KPI MASTER
-- =========================================================

CREATE TABLE IF NOT EXISTS hr_kpis (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  kra_id TEXT NOT NULL,

  kpi_code TEXT,
  kpi_name TEXT NOT NULL,
  description TEXT,

  target_type TEXT NOT NULL DEFAULT 'NUMBER',
  measurement_unit TEXT,
  measurement_method TEXT,

  default_target REAL,
  default_weight REAL NOT NULL DEFAULT 0,

  is_active INTEGER NOT NULL DEFAULT 1,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (kra_id) REFERENCES hr_kras(id)
);

CREATE INDEX IF NOT EXISTS idx_hr_kpis_assoc
ON hr_kpis (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_kpis_kra
ON hr_kpis (association_id, kra_id);

CREATE INDEX IF NOT EXISTS idx_hr_kpis_active
ON hr_kpis (association_id, is_active);

-- =========================================================
-- EMPLOYEE GOALS
-- =========================================================

CREATE TABLE IF NOT EXISTS hr_employee_goals (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  cycle_id TEXT NOT NULL,
  employee_id TEXT NOT NULL,
  kra_id TEXT,
  kpi_id TEXT,

  goal_title TEXT NOT NULL,
  goal_description TEXT,

  target_value REAL,
  actual_value REAL,
  achievement_percentage REAL NOT NULL DEFAULT 0,

  weight REAL NOT NULL DEFAULT 0,
  score REAL NOT NULL DEFAULT 0,

  status TEXT NOT NULL DEFAULT 'DRAFT',

  employee_comments TEXT,
  manager_comments TEXT,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (cycle_id) REFERENCES hr_performance_cycles(id),
  FOREIGN KEY (kra_id) REFERENCES hr_kras(id),
  FOREIGN KEY (kpi_id) REFERENCES hr_kpis(id)
);

CREATE INDEX IF NOT EXISTS idx_hr_employee_goals_assoc
ON hr_employee_goals (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_employee_goals_employee
ON hr_employee_goals (association_id, employee_id);

CREATE INDEX IF NOT EXISTS idx_hr_employee_goals_cycle
ON hr_employee_goals (association_id, cycle_id);

CREATE INDEX IF NOT EXISTS idx_hr_employee_goals_status
ON hr_employee_goals (association_id, status);

-- =========================================================
-- SELF APPRAISALS
-- =========================================================

CREATE TABLE IF NOT EXISTS hr_self_appraisals (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  cycle_id TEXT NOT NULL,
  employee_id TEXT NOT NULL,

  achievements TEXT,
  challenges TEXT,
  training_needs TEXT,
  career_goals TEXT,
  employee_comments TEXT,

  status TEXT NOT NULL DEFAULT 'DRAFT',
  submitted_at TEXT,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (cycle_id) REFERENCES hr_performance_cycles(id)
);

CREATE INDEX IF NOT EXISTS idx_hr_self_appraisals_assoc
ON hr_self_appraisals (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_self_appraisals_employee
ON hr_self_appraisals (association_id, employee_id);

CREATE INDEX IF NOT EXISTS idx_hr_self_appraisals_cycle
ON hr_self_appraisals (association_id, cycle_id);

CREATE INDEX IF NOT EXISTS idx_hr_self_appraisals_status
ON hr_self_appraisals (association_id, status);