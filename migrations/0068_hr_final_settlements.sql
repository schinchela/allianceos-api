CREATE TABLE IF NOT EXISTS hr_final_settlements (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  employee_exit_id TEXT NOT NULL,
  employee_id TEXT NOT NULL,

  settlement_number TEXT NOT NULL,

  basic_pay REAL DEFAULT 0,
  earned_salary REAL DEFAULT 0,
  leave_encashment REAL DEFAULT 0,
  bonus_amount REAL DEFAULT 0,
  gratuity_amount REAL DEFAULT 0,
  notice_pay_recovery REAL DEFAULT 0,
  asset_recovery REAL DEFAULT 0,
  loan_recovery REAL DEFAULT 0,
  other_earnings REAL DEFAULT 0,
  other_deductions REAL DEFAULT 0,

  gross_payable REAL DEFAULT 0,
  total_deductions REAL DEFAULT 0,
  net_payable REAL DEFAULT 0,

  status TEXT NOT NULL DEFAULT 'DRAFT',

  prepared_by TEXT,
  prepared_at TEXT,
  approved_by TEXT,
  approved_at TEXT,
  paid_at TEXT,

  remarks TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_hr_final_settlements_association
ON hr_final_settlements (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_final_settlements_employee
ON hr_final_settlements (association_id, employee_id);

CREATE INDEX IF NOT EXISTS idx_hr_final_settlements_exit
ON hr_final_settlements (association_id, employee_exit_id);

CREATE INDEX IF NOT EXISTS idx_hr_final_settlements_status
ON hr_final_settlements (association_id, status);