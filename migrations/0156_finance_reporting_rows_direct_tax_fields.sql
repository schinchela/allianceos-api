ALTER TABLE finance_reporting_rows
ADD COLUMN direct_tax_code TEXT;

ALTER TABLE finance_reporting_rows
ADD COLUMN challan_code TEXT;

ALTER TABLE finance_reporting_rows
ADD COLUMN return_code TEXT;

ALTER TABLE finance_reporting_rows
ADD COLUMN certificate_number TEXT;

ALTER TABLE finance_reporting_rows
ADD COLUMN section_reference TEXT;

ALTER TABLE finance_reporting_rows
ADD COLUMN legacy_section_reference TEXT;

CREATE INDEX IF NOT EXISTS idx_finance_reporting_rows_direct_tax
ON finance_reporting_rows (
  finance_tenant_id,
  organization_id,
  direct_tax_code,
  challan_code,
  return_code
);

CREATE INDEX IF NOT EXISTS idx_finance_reporting_rows_section_reference
ON finance_reporting_rows (
  finance_tenant_id,
  organization_id,
  section_reference
);