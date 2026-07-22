ALTER TABLE finance_document_outstanding
ADD COLUMN document_number TEXT;

ALTER TABLE finance_document_outstanding
ADD COLUMN document_date TEXT;

ALTER TABLE finance_document_outstanding
ADD COLUMN due_date TEXT;

ALTER TABLE finance_document_outstanding
ADD COLUMN reference_number TEXT;

CREATE INDEX IF NOT EXISTS idx_finance_document_outstanding_due_date
ON finance_document_outstanding (
  tenant_id,
  finance_tenant_id,
  organization_id,
  due_date
);

CREATE INDEX IF NOT EXISTS idx_finance_document_outstanding_document_date
ON finance_document_outstanding (
  tenant_id,
  finance_tenant_id,
  organization_id,
  document_date
);