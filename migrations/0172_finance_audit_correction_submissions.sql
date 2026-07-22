PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS finance_audit_correction_submissions (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  engagement_id TEXT NOT NULL,
  engagement_voucher_id TEXT NOT NULL,
  exception_id TEXT NOT NULL,
  original_posting_request_id TEXT,
  corrected_posting_request_id TEXT NOT NULL,
  management_response TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING_AUDITOR_REVIEW'
    CHECK (
      status IN (
        'PENDING_AUDITOR_REVIEW',
        'ACCEPTED',
        'REJECTED'
      )
    ),
  submitted_by TEXT,
  submitted_at TEXT NOT NULL,
  reviewed_by TEXT,
  reviewed_at TEXT,
  auditor_conclusion TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_finance_audit_correction_pending
ON finance_audit_correction_submissions (
  tenant_id,
  finance_tenant_id,
  organization_id,
  exception_id
)
WHERE status = 'PENDING_AUDITOR_REVIEW';

CREATE INDEX IF NOT EXISTS ix_finance_audit_correction_queue
ON finance_audit_correction_submissions (
  tenant_id,
  finance_tenant_id,
  organization_id,
  status,
  submitted_at DESC
);

CREATE INDEX IF NOT EXISTS ix_finance_audit_correction_voucher
ON finance_audit_correction_submissions (
  engagement_voucher_id,
  submitted_at DESC
);
