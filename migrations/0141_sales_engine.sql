-- =========================
-- SALES INVOICE MASTER
-- =========================
CREATE TABLE IF NOT EXISTS finance_sales_invoices (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,

  invoice_number TEXT,
  invoice_date TEXT NOT NULL,

  customer_id TEXT NOT NULL,

  billing_mode TEXT NOT NULL,
  -- PO_BASED | DIRECT

  purchase_order_id TEXT,

  reference_number TEXT,
  narration TEXT,

  status TEXT NOT NULL,
  -- DRAFT | VALIDATED | POSTED | CANCELLED

  total_tax_amount REAL DEFAULT 0,
  total_amount REAL NOT NULL,
  net_amount REAL NOT NULL,

  tax_profile_snapshot TEXT,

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

-- =========================
-- SALES INVOICE LINES
-- =========================
CREATE TABLE IF NOT EXISTS finance_sales_invoice_lines (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,

  sales_invoice_id TEXT NOT NULL,

  line_number INTEGER NOT NULL,

  item_type TEXT NOT NULL,
  -- GOODS | SERVICE

  item_source_id TEXT,

  description TEXT NOT NULL,

  quantity REAL NOT NULL,
  rate REAL NOT NULL,

  amount REAL NOT NULL,

  tax_profile_id TEXT,
  hsn_sac_code TEXT,

  tax_rate REAL DEFAULT 0,
  tax_amount REAL DEFAULT 0,

  gross_amount REAL NOT NULL,

  purchase_order_line_id TEXT,

  created_at TEXT NOT NULL,
  created_by TEXT
);

-- =========================
-- INDEXES
-- =========================
CREATE INDEX IF NOT EXISTS idx_sales_invoice_org
ON finance_sales_invoices(organization_id);

CREATE INDEX IF NOT EXISTS idx_sales_invoice_status
ON finance_sales_invoices(status);

CREATE INDEX IF NOT EXISTS idx_sales_invoice_po
ON finance_sales_invoices(purchase_order_id);

CREATE INDEX IF NOT EXISTS idx_sales_invoice_lines_parent
ON finance_sales_invoice_lines(sales_invoice_id);