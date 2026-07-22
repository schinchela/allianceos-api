CREATE TABLE IF NOT EXISTS finance_purchase_payments (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,

  payment_date TEXT NOT NULL,
  vendor_id TEXT NOT NULL,
  bank_account_id TEXT NOT NULL,
  payment_mode TEXT NOT NULL,
  narration TEXT,

  status TEXT NOT NULL,
  total_amount REAL NOT NULL DEFAULT 0,

  posting_request_id TEXT,

  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT
);
CREATE TABLE IF NOT EXISTS finance_purchase_payment_lines (
  id TEXT PRIMARY KEY,
  payment_id TEXT NOT NULL,
  obligation_id TEXT NOT NULL,
  payment_amount REAL NOT NULL
);
