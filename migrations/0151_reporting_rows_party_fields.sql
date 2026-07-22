ALTER TABLE finance_reporting_rows
ADD COLUMN party_id TEXT;

ALTER TABLE finance_reporting_rows
ADD COLUMN party_type TEXT;

ALTER TABLE finance_reporting_rows
ADD COLUMN party_role TEXT;

CREATE INDEX IF NOT EXISTS idx_finance_reporting_rows_party
ON finance_reporting_rows (
  finance_tenant_id,
  organization_id,
  report_code,
  party_id,
  transaction_date
);