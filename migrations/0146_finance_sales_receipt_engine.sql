CREATE TABLE IF NOT EXISTS finance_sales_receipts (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,
  receipt_number TEXT,
  receipt_date TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  bank_account_id TEXT NOT NULL,
  payment_mode TEXT NOT NULL,
  reference_number TEXT,
  narration TEXT,
  status TEXT NOT NULL,
  total_amount REAL NOT NULL,
  posting_request_id TEXT,
  posted_at TEXT,
  posted_by TEXT,
  cancelled_at TEXT,
  cancelled_by TEXT,
  cancellation_reason TEXT,
  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT,
  updated_by TEXT
);

CREATE TABLE IF NOT EXISTS finance_sales_receipt_lines (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  sales_receipt_id TEXT NOT NULL,
  obligation_id TEXT NOT NULL,
  source_document_type TEXT,
  source_document_id TEXT,
  original_amount REAL NOT NULL,
  outstanding_before REAL NOT NULL,
  receipt_amount REAL NOT NULL,
  outstanding_after REAL NOT NULL,
  created_at TEXT NOT NULL,
  created_by TEXT
);

CREATE TABLE IF NOT EXISTS finance_sales_receipt_events (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  sales_receipt_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  event_payload TEXT,
  created_at TEXT NOT NULL,
  created_by TEXT
);