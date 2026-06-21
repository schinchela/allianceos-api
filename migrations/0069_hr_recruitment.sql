CREATE TABLE IF NOT EXISTS hr_job_openings (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  job_code TEXT NOT NULL,
  job_title TEXT NOT NULL,
  department_id TEXT,
  designation_id TEXT,
  employment_type_id TEXT,

  openings_count INTEGER NOT NULL DEFAULT 1,
  location TEXT,
  hiring_manager_id TEXT,

  job_description TEXT,
  requirements TEXT,

  status TEXT NOT NULL DEFAULT 'DRAFT',

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hr_candidates (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  candidate_code TEXT NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT,
  display_name TEXT NOT NULL,

  email TEXT,
  phone TEXT,
  location TEXT,

  total_experience_years REAL DEFAULT 0,
  current_employer TEXT,
  current_ctc REAL DEFAULT 0,
  expected_ctc REAL DEFAULT 0,

  resume_url TEXT,
  source TEXT,
  status TEXT NOT NULL DEFAULT 'NEW',

  notes TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hr_applications (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  candidate_id TEXT NOT NULL,
  job_opening_id TEXT NOT NULL,

  applied_date TEXT NOT NULL,
  source TEXT,
  current_stage TEXT NOT NULL DEFAULT 'SCREENING',
  status TEXT NOT NULL DEFAULT 'ACTIVE',

  remarks TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hr_interviews (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  application_id TEXT NOT NULL,
  candidate_id TEXT NOT NULL,
  job_opening_id TEXT NOT NULL,

  interview_round TEXT NOT NULL,
  scheduled_at TEXT,
  interviewer_id TEXT,

  mode TEXT,
  location_or_link TEXT,

  status TEXT NOT NULL DEFAULT 'SCHEDULED',
  feedback TEXT,
  rating INTEGER,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hr_offers (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  offer_number TEXT NOT NULL,
  application_id TEXT NOT NULL,
  candidate_id TEXT NOT NULL,
  job_opening_id TEXT NOT NULL,

  offered_ctc REAL DEFAULT 0,
  joining_date TEXT,

  status TEXT NOT NULL DEFAULT 'DRAFT',
  remarks TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hr_joining_tracker (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  offer_id TEXT NOT NULL,
  application_id TEXT NOT NULL,
  candidate_id TEXT NOT NULL,
  job_opening_id TEXT NOT NULL,

  document_collection_status TEXT NOT NULL DEFAULT 'PENDING',
  background_verification_status TEXT NOT NULL DEFAULT 'PENDING',
  offer_acceptance_status TEXT NOT NULL DEFAULT 'PENDING',
  joining_confirmation_status TEXT NOT NULL DEFAULT 'PENDING',

  employee_id TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING',

  remarks TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_hr_job_openings_association
ON hr_job_openings (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_job_openings_status
ON hr_job_openings (association_id, status);

CREATE INDEX IF NOT EXISTS idx_hr_candidates_association
ON hr_candidates (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_candidates_status
ON hr_candidates (association_id, status);

CREATE INDEX IF NOT EXISTS idx_hr_applications_association
ON hr_applications (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_applications_candidate
ON hr_applications (association_id, candidate_id);

CREATE INDEX IF NOT EXISTS idx_hr_applications_job
ON hr_applications (association_id, job_opening_id);

CREATE INDEX IF NOT EXISTS idx_hr_interviews_application
ON hr_interviews (association_id, application_id);

CREATE INDEX IF NOT EXISTS idx_hr_offers_application
ON hr_offers (association_id, application_id);

CREATE INDEX IF NOT EXISTS idx_hr_joining_tracker_offer
ON hr_joining_tracker (association_id, offer_id);