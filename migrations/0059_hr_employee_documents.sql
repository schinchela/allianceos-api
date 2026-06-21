CREATE TABLE IF NOT EXISTS hr_employee_documents (
  id TEXT PRIMARY KEY,

  association_id TEXT NOT NULL,
  employee_id TEXT NOT NULL,

  document_type TEXT NOT NULL,
  document_name TEXT NOT NULL,
  document_number TEXT,

  issue_date TEXT,
  expiry_date TEXT,

  file_url TEXT,
  file_name TEXT,
  file_type TEXT,
  file_size INTEGER,

  status TEXT NOT NULL DEFAULT 'PENDING',

  verification_notes TEXT,
  verified_at TEXT,
  verified_by TEXT,

  remarks TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  FOREIGN KEY (employee_id)
    REFERENCES hr_employees(id)
);

CREATE INDEX IF NOT EXISTS idx_hr_employee_documents_association
ON hr_employee_documents (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_employee_documents_employee
ON hr_employee_documents (employee_id);

CREATE INDEX IF NOT EXISTS idx_hr_employee_documents_type
ON hr_employee_documents (association_id, document_type);

CREATE INDEX IF NOT EXISTS idx_hr_employee_documents_status
ON hr_employee_documents (association_id, status);

CREATE INDEX IF NOT EXISTS idx_hr_employee_documents_expiry
ON hr_employee_documents (association_id, expiry_date);