-- =========================================================
-- 0084_hr_training_management.sql
-- AllianceOS HRM - Training & Learning Management
-- =========================================================

CREATE TABLE IF NOT EXISTS hr_training_programs (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  program_code TEXT,
  program_name TEXT NOT NULL,
  program_type TEXT NOT NULL DEFAULT 'INTERNAL',
  category TEXT,

  description TEXT,
  learning_objectives TEXT,

  duration_hours REAL NOT NULL DEFAULT 0,
  delivery_mode TEXT NOT NULL DEFAULT 'CLASSROOM',

  trainer_name TEXT,
  provider_name TEXT,

  is_mandatory INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_hr_training_programs_assoc
ON hr_training_programs (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_training_programs_active
ON hr_training_programs (association_id, is_active);

CREATE TABLE IF NOT EXISTS hr_training_sessions (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  program_id TEXT NOT NULL,

  session_title TEXT NOT NULL,
  session_date TEXT NOT NULL,
  start_time TEXT,
  end_time TEXT,

  location TEXT,
  meeting_link TEXT,

  max_participants INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'SCHEDULED',

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (program_id) REFERENCES hr_training_programs(id)
);

CREATE INDEX IF NOT EXISTS idx_hr_training_sessions_assoc
ON hr_training_sessions (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_training_sessions_program
ON hr_training_sessions (association_id, program_id);

CREATE INDEX IF NOT EXISTS idx_hr_training_sessions_status
ON hr_training_sessions (association_id, status);

CREATE TABLE IF NOT EXISTS hr_training_enrollments (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  program_id TEXT NOT NULL,
  session_id TEXT,
  employee_id TEXT NOT NULL,

  enrollment_source TEXT NOT NULL DEFAULT 'HR_ASSIGNED',
  status TEXT NOT NULL DEFAULT 'ENROLLED',

  assigned_by TEXT,
  assigned_at TEXT,

  completed_at TEXT,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (program_id) REFERENCES hr_training_programs(id),
  FOREIGN KEY (session_id) REFERENCES hr_training_sessions(id)
);

CREATE INDEX IF NOT EXISTS idx_hr_training_enrollments_assoc
ON hr_training_enrollments (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_training_enrollments_employee
ON hr_training_enrollments (association_id, employee_id);

CREATE INDEX IF NOT EXISTS idx_hr_training_enrollments_program
ON hr_training_enrollments (association_id, program_id);

CREATE INDEX IF NOT EXISTS idx_hr_training_enrollments_status
ON hr_training_enrollments (association_id, status);

CREATE TABLE IF NOT EXISTS hr_training_attendance (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  session_id TEXT NOT NULL,
  enrollment_id TEXT,
  employee_id TEXT NOT NULL,

  attendance_status TEXT NOT NULL DEFAULT 'PRESENT',
  attended_hours REAL NOT NULL DEFAULT 0,
  remarks TEXT,

  marked_by TEXT,
  marked_at TEXT,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (session_id) REFERENCES hr_training_sessions(id),
  FOREIGN KEY (enrollment_id) REFERENCES hr_training_enrollments(id)
);

CREATE INDEX IF NOT EXISTS idx_hr_training_attendance_assoc
ON hr_training_attendance (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_training_attendance_session
ON hr_training_attendance (association_id, session_id);

CREATE INDEX IF NOT EXISTS idx_hr_training_attendance_employee
ON hr_training_attendance (association_id, employee_id);

CREATE TABLE IF NOT EXISTS hr_training_feedback (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  program_id TEXT NOT NULL,
  session_id TEXT,
  employee_id TEXT NOT NULL,

  rating REAL NOT NULL DEFAULT 0,
  feedback_text TEXT,
  trainer_feedback TEXT,
  improvement_suggestions TEXT,

  submitted_at TEXT,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (program_id) REFERENCES hr_training_programs(id),
  FOREIGN KEY (session_id) REFERENCES hr_training_sessions(id)
);

CREATE INDEX IF NOT EXISTS idx_hr_training_feedback_assoc
ON hr_training_feedback (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_training_feedback_employee
ON hr_training_feedback (association_id, employee_id);

CREATE INDEX IF NOT EXISTS idx_hr_training_feedback_program
ON hr_training_feedback (association_id, program_id);

CREATE TABLE IF NOT EXISTS hr_training_certificates (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  program_id TEXT NOT NULL,
  session_id TEXT,
  employee_id TEXT NOT NULL,

  certificate_number TEXT,
  certificate_name TEXT NOT NULL,
  issued_date TEXT,
  expiry_date TEXT,

  file_url TEXT,
  status TEXT NOT NULL DEFAULT 'ISSUED',

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (program_id) REFERENCES hr_training_programs(id),
  FOREIGN KEY (session_id) REFERENCES hr_training_sessions(id)
);

CREATE INDEX IF NOT EXISTS idx_hr_training_certificates_assoc
ON hr_training_certificates (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_training_certificates_employee
ON hr_training_certificates (association_id, employee_id);

CREATE INDEX IF NOT EXISTS idx_hr_training_certificates_program
ON hr_training_certificates (association_id, program_id);

CREATE INDEX IF NOT EXISTS idx_hr_training_certificates_expiry
ON hr_training_certificates (association_id, expiry_date);