-- ============================================
-- HR PAYROLL APPROVALS
-- ============================================

CREATE TABLE IF NOT EXISTS hr_payroll_approvals (
    id TEXT PRIMARY KEY,

    association_id TEXT NOT NULL,
    payroll_run_id TEXT NOT NULL,

    approval_level INTEGER NOT NULL DEFAULT 1,

    approver_user_id TEXT NOT NULL,

    status TEXT NOT NULL DEFAULT 'PENDING'
        CHECK (
            status IN (
                'PENDING',
                'APPROVED',
                'REJECTED'
            )
        ),

    comments TEXT,

    action_at TEXT,

    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_hr_payroll_approvals_association
ON hr_payroll_approvals(association_id);

CREATE INDEX IF NOT EXISTS idx_hr_payroll_approvals_run
ON hr_payroll_approvals(payroll_run_id);

CREATE INDEX IF NOT EXISTS idx_hr_payroll_approvals_status
ON hr_payroll_approvals(status);

CREATE INDEX IF NOT EXISTS idx_hr_payroll_approvals_approver
ON hr_payroll_approvals(approver_user_id);

-- ============================================
-- PAYROLL APPROVAL HISTORY
-- ============================================

CREATE TABLE IF NOT EXISTS hr_payroll_approval_history (
    id TEXT PRIMARY KEY,

    association_id TEXT NOT NULL,
    payroll_run_id TEXT NOT NULL,

    action TEXT NOT NULL
        CHECK (
            action IN (
                'SUBMITTED',
                'APPROVED',
                'REJECTED',
                'LOCKED',
                'UNLOCKED'
            )
        ),

    performed_by TEXT,

    comments TEXT,

    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_hr_payroll_approval_history_association
ON hr_payroll_approval_history(association_id);

CREATE INDEX IF NOT EXISTS idx_hr_payroll_approval_history_run
ON hr_payroll_approval_history(payroll_run_id);

-- ============================================
-- PAYROLL RUN ENHANCEMENTS
-- ============================================
-- approved_at and approved_by already exist
-- from previous payroll migrations.
-- Only add the new workflow columns.

ALTER TABLE hr_payroll_runs
ADD COLUMN locked_at TEXT;

ALTER TABLE hr_payroll_runs
ADD COLUMN locked_by TEXT;

ALTER TABLE hr_payroll_runs
ADD COLUMN submitted_at TEXT;

ALTER TABLE hr_payroll_runs
ADD COLUMN submitted_by TEXT;