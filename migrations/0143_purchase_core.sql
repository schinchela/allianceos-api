CREATE TABLE IF NOT EXISTS finance_purchase_orders (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,

  purchase_order_number TEXT,
  purchase_order_date TEXT NOT NULL,

  vendor_id TEXT NOT NULL,

  status TEXT NOT NULL,
  -- DRAFT | CONFIRMED | PARTIALLY_RECEIVED | CLOSED | CANCELLED

  total_amount REAL NOT NULL,

  created_at TEXT NOT NULL,
  created_by TEXT
);

CREATE TABLE IF NOT EXISTS finance_purchase_order_lines (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,

  purchase_order_id TEXT NOT NULL,

  line_number INTEGER NOT NULL,

  item_type TEXT NOT NULL,
  -- GOODS | SERVICE

  description TEXT NOT NULL,

  quantity REAL NOT NULL,
  received_qty REAL DEFAULT 0,
  remaining_qty REAL DEFAULT 0,

  rate REAL NOT NULL,
  amount REAL NOT NULL,

  created_at TEXT NOT NULL,
  created_by TEXT
);

CREATE TABLE IF NOT EXISTS finance_goods_receipts (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,

  grn_number TEXT,
  grn_date TEXT NOT NULL,

  purchase_order_id TEXT NOT NULL,

  vendor_id TEXT NOT NULL,

  status TEXT NOT NULL,
  -- DRAFT | POSTED | CANCELLED

  created_at TEXT NOT NULL,
  created_by TEXT
);

CREATE TABLE IF NOT EXISTS finance_goods_receipt_lines (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,

  grn_id TEXT NOT NULL,

  purchase_order_line_id TEXT NOT NULL,

  quantity_received REAL NOT NULL,

  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS finance_vendor_invoices (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,

  vendor_invoice_number TEXT,
  vendor_invoice_date TEXT NOT NULL,

  vendor_id TEXT NOT NULL,

  purchase_order_id TEXT,

  status TEXT NOT NULL,
  -- DRAFT | VALIDATED | POSTED | CANCELLED

  total_amount REAL NOT NULL,
  total_tax_amount REAL DEFAULT 0,
  net_amount REAL DEFAULT 0,

  tax_profile_snapshot TEXT,

  posting_request_id TEXT,

  created_at TEXT NOT NULL,
  created_by TEXT
);

CREATE TABLE IF NOT EXISTS finance_vendor_invoice_lines (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,

  vendor_invoice_id TEXT NOT NULL,

  purchase_order_line_id TEXT,

  description TEXT NOT NULL,

  quantity REAL NOT NULL,
  rate REAL NOT NULL,

  amount REAL NOT NULL,

  tax_amount REAL DEFAULT 0,
  gross_amount REAL DEFAULT 0,

  created_at TEXT NOT NULL
);

