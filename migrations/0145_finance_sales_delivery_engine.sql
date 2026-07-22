ALTER TABLE finance_sales_orders
ADD COLUMN fulfilled_quantity REAL NOT NULL DEFAULT 0;

ALTER TABLE finance_sales_orders
ADD COLUMN remaining_quantity REAL NOT NULL DEFAULT 0;

ALTER TABLE finance_sales_orders
ADD COLUMN completion_percentage REAL NOT NULL DEFAULT 0;

ALTER TABLE finance_sales_orders
ADD COLUMN last_fulfilment_date TEXT;

CREATE TABLE IF NOT EXISTS finance_sales_deliveries (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,
  delivery_number TEXT,
  delivery_date TEXT NOT NULL,
  sales_order_id TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  status TEXT NOT NULL,
  total_quantity REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT,
  updated_by TEXT
);

CREATE TABLE IF NOT EXISTS finance_sales_delivery_lines (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  delivery_id TEXT NOT NULL,
  sales_order_line_id TEXT NOT NULL,
  line_number INTEGER NOT NULL,
  item_type TEXT NOT NULL,
  description TEXT NOT NULL,
  quantity REAL NOT NULL,
  created_at TEXT NOT NULL,
  created_by TEXT
);

CREATE TABLE IF NOT EXISTS finance_sales_delivery_events (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  delivery_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  event_payload TEXT,
  created_at TEXT NOT NULL,
  created_by TEXT
);