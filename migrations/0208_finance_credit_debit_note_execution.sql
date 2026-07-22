CREATE TABLE IF NOT EXISTS finance_note_adjustment_executions (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  note_kind TEXT NOT NULL CHECK (note_kind IN ('CREDIT_NOTE', 'DEBIT_NOTE')),
  note_id TEXT NOT NULL,
  original_document_type TEXT NOT NULL CHECK (original_document_type IN ('SALES_INVOICE', 'PURCHASE_INVOICE')),
  original_document_id TEXT NOT NULL,
  original_document_number TEXT,
  original_document_date TEXT NOT NULL,
  party_id TEXT,
  adjustment_amount REAL NOT NULL CHECK (adjustment_amount > 0),
  obligation_id TEXT,
  obligation_effect TEXT NOT NULL CHECK (obligation_effect IN ('REDUCE', 'INCREASE')),
  posting_request_id TEXT NOT NULL,
  tax_profile_snapshot TEXT,
  status TEXT NOT NULL DEFAULT 'EXECUTED' CHECK (status IN ('EXECUTED', 'REVERSED')),
  executed_at TEXT NOT NULL,
  executed_by TEXT,
  reversed_at TEXT,
  reversed_by TEXT,
  reversal_reason TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_note_adjustment_active_note
ON finance_note_adjustment_executions(finance_tenant_id, organization_id, note_kind, note_id)
WHERE status = 'EXECUTED';

CREATE INDEX IF NOT EXISTS idx_note_adjustment_original_document
ON finance_note_adjustment_executions(finance_tenant_id, organization_id, original_document_type, original_document_id, status);

CREATE INDEX IF NOT EXISTS idx_note_adjustment_obligation
ON finance_note_adjustment_executions(finance_tenant_id, organization_id, obligation_id, status);

CREATE INDEX IF NOT EXISTS idx_note_adjustment_reporting
ON finance_note_adjustment_executions(finance_tenant_id, organization_id, original_document_date, note_kind, status);
