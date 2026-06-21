-- =====================================================
-- HRM FOUNDATION
-- =====================================================

CREATE TABLE IF NOT EXISTS hr_departments (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  department_code TEXT NOT NULL,
  department_name TEXT NOT NULL,
  description TEXT,

  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hr_designations (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  designation_code TEXT NOT NULL,
  designation_name TEXT NOT NULL,
  department_id TEXT,
  level_name TEXT,
  description TEXT,

  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hr_employment_types (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  type_code TEXT NOT NULL,
  type_name TEXT NOT NULL,
  description TEXT,

  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hr_employees (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  employee_number TEXT NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT,
  display_name TEXT NOT NULL,

  email TEXT,
  phone TEXT,

  department_id TEXT,
  designation_id TEXT,
  employment_type_id TEXT,
  manager_id TEXT,

  joining_date TEXT,
  confirmation_date TEXT,

  status TEXT NOT NULL DEFAULT 'ACTIVE',

  date_of_birth TEXT,
  gender TEXT,
  blood_group TEXT,

  address_line1 TEXT,
  address_line2 TEXT,
  city TEXT,
  state TEXT,
  postal_code TEXT,
  country TEXT DEFAULT 'India',

  emergency_contact_name TEXT,
  emergency_contact_phone TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hr_leave_types (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  leave_code TEXT NOT NULL,
  leave_name TEXT NOT NULL,
  annual_quota REAL NOT NULL DEFAULT 0,

  carry_forward_allowed INTEGER NOT NULL DEFAULT 0,
  requires_approval INTEGER NOT NULL DEFAULT 1,

  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hr_leave_requests (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  employee_id TEXT NOT NULL,
  leave_type_id TEXT NOT NULL,

  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  total_days REAL NOT NULL DEFAULT 1,

  reason TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING',

  approved_by TEXT,
  approved_at TEXT,
  rejection_reason TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hr_attendance_records (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  employee_id TEXT NOT NULL,
  attendance_date TEXT NOT NULL,

  status TEXT NOT NULL DEFAULT 'PRESENT',
  check_in_time TEXT,
  check_out_time TEXT,

  source TEXT NOT NULL DEFAULT 'MANUAL',
  device_id TEXT,

  remarks TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_hr_departments_association
ON hr_departments(association_id);

CREATE INDEX IF NOT EXISTS idx_hr_designations_association
ON hr_designations(association_id);

CREATE INDEX IF NOT EXISTS idx_hr_employment_types_association
ON hr_employment_types(association_id);

CREATE INDEX IF NOT EXISTS idx_hr_employees_association
ON hr_employees(association_id);

CREATE INDEX IF NOT EXISTS idx_hr_leave_types_association
ON hr_leave_types(association_id);

CREATE INDEX IF NOT EXISTS idx_hr_leave_requests_association
ON hr_leave_requests(association_id);

CREATE INDEX IF NOT EXISTS idx_hr_attendance_association
ON hr_attendance_records(association_id);

CREATE INDEX IF NOT EXISTS idx_hr_attendance_employee_date
ON hr_attendance_records(employee_id, attendance_date);

-- =====================================================
-- SEED DATA
-- =====================================================

INSERT OR IGNORE INTO hr_departments (
  id, association_id, department_code, department_name, description,
  is_active, sort_order, created_at, updated_at
)
VALUES
('dept_admin','assoc_utkal_chamber','ADMIN','Administration','Administration department',1,1,datetime('now'),datetime('now')),
('dept_membership','assoc_utkal_chamber','MEMBERSHIP','Membership','Membership operations department',1,2,datetime('now'),datetime('now')),
('dept_finance','assoc_utkal_chamber','FINANCE','Finance','Finance and accounts department',1,3,datetime('now'),datetime('now')),
('dept_hr','assoc_utkal_chamber','HR','Human Resources','Human resources department',1,4,datetime('now'),datetime('now'));

INSERT OR IGNORE INTO hr_designations (
  id, association_id, designation_code, designation_name, department_id, level_name, description,
  is_active, sort_order, created_at, updated_at
)
VALUES
('desig_manager','assoc_utkal_chamber','MANAGER','Manager',NULL,'Manager','Department manager',1,1,datetime('now'),datetime('now')),
('desig_officer','assoc_utkal_chamber','OFFICER','Officer',NULL,'Officer','Officer level role',1,2,datetime('now'),datetime('now')),
('desig_executive','assoc_utkal_chamber','EXECUTIVE','Executive',NULL,'Executive','Executive level role',1,3,datetime('now'),datetime('now')),
('desig_assistant','assoc_utkal_chamber','ASSISTANT','Assistant',NULL,'Assistant','Assistant level role',1,4,datetime('now'),datetime('now'));

INSERT OR IGNORE INTO hr_employment_types (
  id, association_id, type_code, type_name, description,
  is_active, sort_order, created_at, updated_at
)
VALUES
('emptype_permanent','assoc_utkal_chamber','PERMANENT','Permanent','Permanent employee',1,1,datetime('now'),datetime('now')),
('emptype_contract','assoc_utkal_chamber','CONTRACT','Contract','Contract employee',1,2,datetime('now'),datetime('now')),
('emptype_intern','assoc_utkal_chamber','INTERN','Intern','Internship employee',1,3,datetime('now'),datetime('now')),
('emptype_consultant','assoc_utkal_chamber','CONSULTANT','Consultant','External consultant',1,4,datetime('now'),datetime('now'));

INSERT OR IGNORE INTO hr_leave_types (
  id, association_id, leave_code, leave_name, annual_quota,
  carry_forward_allowed, requires_approval, is_active, sort_order,
  created_at, updated_at
)
VALUES
('leave_cl','assoc_utkal_chamber','CL','Casual Leave',12,0,1,1,1,datetime('now'),datetime('now')),
('leave_sl','assoc_utkal_chamber','SL','Sick Leave',12,0,1,1,2,datetime('now'),datetime('now')),
('leave_el','assoc_utkal_chamber','EL','Earned Leave',15,1,1,1,3,datetime('now'),datetime('now'));

INSERT OR IGNORE INTO hr_employees (
  id, association_id, employee_number, first_name, last_name, display_name,
  email, phone, department_id, designation_id, employment_type_id,
  joining_date, status, created_at, updated_at
)
VALUES
(
  'emp_admin_001',
  'assoc_utkal_chamber',
  'EMP-0001',
  'Amit',
  'Patnaik',
  'Amit Patnaik',
  'amit@utkalchamber.com',
  '9876543210',
  'dept_admin',
  'desig_manager',
  'emptype_permanent',
  date('now'),
  'ACTIVE',
  datetime('now'),
  datetime('now')
);

INSERT OR IGNORE INTO schema_migrations (
  version,
  applied_at
)
VALUES (
  '0036_hrm_foundation',
  datetime('now')
);