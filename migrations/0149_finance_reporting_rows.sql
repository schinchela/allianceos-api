CREATE TABLE IF NOT EXISTS finance_reporting_rows (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,

  posting_request_id TEXT,
  ledger_entry_id TEXT,
  source_engine TEXT,
  source_document_type TEXT,
  source_document_id TEXT,
  source_line_id TEXT,

  country_code TEXT NOT NULL,
  law_code TEXT NOT NULL,
  law_version TEXT NOT NULL,

  report_code TEXT NOT NULL,
  report_name TEXT NOT NULL,
  schedule_code TEXT NOT NULL,
  schedule_name TEXT NOT NULL,
  bucket_code TEXT,
  bucket_name TEXT,
  line_code TEXT NOT NULL,
  line_name TEXT NOT NULL,

  direction TEXT NOT NULL,

  taxable_value REAL NOT NULL DEFAULT 0,
  igst_amount REAL NOT NULL DEFAULT 0,
  cgst_amount REAL NOT NULL DEFAULT 0,
  sgst_amount REAL NOT NULL DEFAULT 0,
  utgst_amount REAL NOT NULL DEFAULT 0,
  cess_amount REAL NOT NULL DEFAULT 0,
  total_tax_amount REAL NOT NULL DEFAULT 0,
  gross_amount REAL NOT NULL DEFAULT 0,

  transaction_date TEXT NOT NULL,

  metadata_json TEXT,
  created_at TEXT NOT NULL,
  created_by TEXT
);

CREATE INDEX IF NOT EXISTS idx_finance_reporting_rows_org_report_period
ON finance_reporting_rows (
  finance_tenant_id,
  organization_id,
  report_code,
  transaction_date
);

CREATE INDEX IF NOT EXISTS idx_finance_reporting_rows_posting
ON finance_reporting_rows (
  finance_tenant_id,
  organization_id,
  posting_request_id
);

CREATE INDEX IF NOT EXISTS idx_finance_reporting_rows_source
ON finance_reporting_rows (
  finance_tenant_id,
  organization_id,
  source_document_type,
  source_document_id
);