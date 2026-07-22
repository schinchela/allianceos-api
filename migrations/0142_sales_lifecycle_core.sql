
-- =========================
-- SALES QUOTATION MASTER
-- =========================
CREATE TABLE IF NOT EXISTS finance_sales_quotations (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,

  quotation_number TEXT,
  quotation_date TEXT NOT NULL,

  customer_id TEXT NOT NULL,

  status TEXT NOT NULL,
  -- DRAFT | SENT | COUNTERED | ACCEPTED | REJECTED | CONVERTED

  valid_until TEXT,

  total_amount REAL NOT NULL,

  reference_number TEXT,
  narration TEXT,

  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT,
  updated_by TEXT
);

-- =========================
-- QUOTATION LINES
-- =========================
CREATE TABLE IF NOT EXISTS finance_sales_quotation_lines (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,

  quotation_id TEXT NOT NULL,

  line_number INTEGER NOT NULL,

  item_type TEXT NOT NULL,
  -- GOODS | SERVICE

  description TEXT NOT NULL,

  quantity REAL NOT NULL,
  rate REAL NOT NULL,

  amount REAL NOT NULL,

  created_at TEXT NOT NULL,
  created_by TEXT
);

-- =========================
-- SALES ORDER MASTER
-- =========================
CREATE TABLE IF NOT EXISTS finance_sales_orders (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,

  order_number TEXT,
  order_date TEXT NOT NULL,

  customer_id TEXT NOT NULL,

  quotation_id TEXT,

  status TEXT NOT NULL,
  -- DRAFT | CONFIRMED | PARTIALLY_CONSUMED | CLOSED | CANCELLED

  total_amount REAL NOT NULL,

  created_at TEXT NOT NULL,
  created_by TEXT
);

-- =========================
-- SALES ORDER LINES
-- =========================
CREATE TABLE IF NOT EXISTS finance_sales_order_lines (
  id TEXT PRIMARY KEY,

  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,

  sales_order_id TEXT NOT NULL,

  line_number INTEGER NOT NULL,

  item_type TEXT NOT NULL,
  -- GOODS | SERVICE

  description TEXT NOT NULL,

  quantity REAL NOT NULL,
  fulfilled_qty REAL DEFAULT 0,
  remaining_qty REAL DEFAULT 0,

  rate REAL NOT NULL,

  amount REAL NOT NULL,

  created_at TEXT NOT NULL,
  created_by TEXT
);