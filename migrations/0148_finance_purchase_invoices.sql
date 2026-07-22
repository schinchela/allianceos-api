CREATE TABLE IF NOT EXISTS finance_purchase_invoices (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,

  invoice_number TEXT,
  invoice_date TEXT NOT NULL,
  vendor_id TEXT NOT NULL,

  source_type TEXT NOT NULL,
  purchase_order_id TEXT,
  grn_id TEXT,

  status TEXT NOT NULL DEFAULT 'DRAFT',

  net_amount NUMERIC NOT NULL DEFAULT 0,
  total_tax_amount NUMERIC NOT NULL DEFAULT 0,
  total_amount NUMERIC NOT NULL DEFAULT 0,

  posting_request_id TEXT,

  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT,
  updated_by TEXT,
  cancelled_at TEXT,
  cancelled_by TEXT
);

CREATE TABLE IF NOT EXISTS finance_purchase_invoice_lines (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  purchase_invoice_id TEXT NOT NULL,

  item_type TEXT NOT NULL,
  description TEXT NOT NULL,

  quantity NUMERIC NOT NULL DEFAULT 0,
  rate NUMERIC NOT NULL DEFAULT 0,
  tax_rate NUMERIC NOT NULL DEFAULT 0,
  tax_amount NUMERIC NOT NULL DEFAULT 0,
  net_amount NUMERIC NOT NULL DEFAULT 0,
  gross_amount NUMERIC NOT NULL DEFAULT 0,

  source_grn_line_id TEXT,
  source_po_line_id TEXT,

  created_at TEXT NOT NULL,
  created_by TEXT,

  FOREIGN KEY (purchase_invoice_id) REFERENCES finance_purchase_invoices(id)
);

CREATE INDEX IF NOT EXISTS idx_finance_purchase_invoices_tenant_org
ON finance_purchase_invoices (tenant_id, finance_tenant_id, organization_id);

CREATE INDEX IF NOT EXISTS idx_finance_purchase_invoice_lines_invoice
ON finance_purchase_invoice_lines (purchase_invoice_id);