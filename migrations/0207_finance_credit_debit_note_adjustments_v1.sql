PRAGMA foreign_keys = OFF;

ALTER TABLE finance_credit_notes ADD COLUMN original_document_type TEXT;
ALTER TABLE finance_credit_notes ADD COLUMN original_document_id TEXT;
ALTER TABLE finance_credit_notes ADD COLUMN original_document_number TEXT;
ALTER TABLE finance_credit_notes ADD COLUMN original_document_date TEXT;
ALTER TABLE finance_credit_notes ADD COLUMN adjustment_reason_code_id TEXT;
ALTER TABLE finance_credit_notes ADD COLUMN tax_profile_snapshot TEXT;
ALTER TABLE finance_credit_notes ADD COLUMN obligation_id TEXT;
ALTER TABLE finance_credit_notes ADD COLUMN reversed_at TEXT;
ALTER TABLE finance_credit_notes ADD COLUMN reversed_by TEXT;
ALTER TABLE finance_credit_notes ADD COLUMN reversal_reason TEXT;
ALTER TABLE finance_credit_notes ADD COLUMN version INTEGER NOT NULL DEFAULT 1;

ALTER TABLE finance_debit_notes ADD COLUMN original_document_type TEXT;
ALTER TABLE finance_debit_notes ADD COLUMN original_document_id TEXT;
ALTER TABLE finance_debit_notes ADD COLUMN original_document_number TEXT;
ALTER TABLE finance_debit_notes ADD COLUMN original_document_date TEXT;
ALTER TABLE finance_debit_notes ADD COLUMN adjustment_reason_code_id TEXT;
ALTER TABLE finance_debit_notes ADD COLUMN tax_profile_snapshot TEXT;
ALTER TABLE finance_debit_notes ADD COLUMN obligation_id TEXT;
ALTER TABLE finance_debit_notes ADD COLUMN reversed_at TEXT;
ALTER TABLE finance_debit_notes ADD COLUMN reversed_by TEXT;
ALTER TABLE finance_debit_notes ADD COLUMN reversal_reason TEXT;
ALTER TABLE finance_debit_notes ADD COLUMN version INTEGER NOT NULL DEFAULT 1;

CREATE UNIQUE INDEX IF NOT EXISTS uq_finance_credit_note_number
ON finance_credit_notes (
  finance_tenant_id,
  organization_id,
  credit_note_number
)
WHERE credit_note_number IS NOT NULL
  AND trim(credit_note_number) <> '';

CREATE UNIQUE INDEX IF NOT EXISTS uq_finance_debit_note_number
ON finance_debit_notes (
  finance_tenant_id,
  organization_id,
  debit_note_number
)
WHERE debit_note_number IS NOT NULL
  AND trim(debit_note_number) <> '';

CREATE INDEX IF NOT EXISTS idx_finance_credit_note_original_document
ON finance_credit_notes (
  finance_tenant_id,
  organization_id,
  original_document_type,
  original_document_id
);

CREATE INDEX IF NOT EXISTS idx_finance_debit_note_original_document
ON finance_debit_notes (
  finance_tenant_id,
  organization_id,
  original_document_type,
  original_document_id
);

CREATE INDEX IF NOT EXISTS idx_finance_credit_note_obligation
ON finance_credit_notes (
  finance_tenant_id,
  organization_id,
  obligation_id
);

CREATE INDEX IF NOT EXISTS idx_finance_debit_note_obligation
ON finance_debit_notes (
  finance_tenant_id,
  organization_id,
  obligation_id
);

CREATE INDEX IF NOT EXISTS idx_finance_credit_note_adjustment_reporting
ON finance_credit_notes (
  finance_tenant_id,
  organization_id,
  credit_note_date,
  credit_note_type,
  status
);

CREATE INDEX IF NOT EXISTS idx_finance_debit_note_adjustment_reporting
ON finance_debit_notes (
  finance_tenant_id,
  organization_id,
  debit_note_date,
  status,
  party_id
);

PRAGMA foreign_keys = ON;
