PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS finance_purchase_requests (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,
  request_number TEXT,
  request_date TEXT NOT NULL,
  required_by_date TEXT,
  requester_id TEXT,
  department_id TEXT,
  priority TEXT NOT NULL DEFAULT 'NORMAL',
  purpose TEXT,
  preferred_vendor_id TEXT,
  status TEXT NOT NULL DEFAULT 'DRAFT',
  total_estimated_amount REAL NOT NULL DEFAULT 0,
  converted_purchase_order_id TEXT,
  submitted_at TEXT,
  submitted_by TEXT,
  approved_at TEXT,
  approved_by TEXT,
  rejected_at TEXT,
  rejected_by TEXT,
  rejection_reason TEXT,
  returned_at TEXT,
  returned_by TEXT,
  return_reason TEXT,
  cancelled_at TEXT,
  cancelled_by TEXT,
  cancellation_reason TEXT,
  converted_at TEXT,
  converted_by TEXT,
  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT NOT NULL,
  updated_by TEXT,
  CHECK (
    status IN (
      'DRAFT',
      'SUBMITTED',
      'RETURNED',
      'APPROVED',
      'REJECTED',
      'CONVERTED_TO_ORDER',
      'CANCELLED'
    )
  ),
  CHECK (
    priority IN (
      'LOW',
      'NORMAL',
      'HIGH',
      'URGENT'
    )
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_finance_purchase_requests_number
  ON finance_purchase_requests (
    tenant_id,
    finance_tenant_id,
    organization_id,
    financial_year_id,
    request_number
  )
  WHERE request_number IS NOT NULL;

CREATE INDEX IF NOT EXISTS ix_finance_purchase_requests_scope_status
  ON finance_purchase_requests (
    tenant_id,
    finance_tenant_id,
    organization_id,
    status,
    request_date
  );

CREATE INDEX IF NOT EXISTS ix_finance_purchase_requests_requester
  ON finance_purchase_requests (
    tenant_id,
    finance_tenant_id,
    organization_id,
    requester_id,
    request_date
  );

CREATE TABLE IF NOT EXISTS finance_purchase_request_lines (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  purchase_request_id TEXT NOT NULL,
  line_number INTEGER NOT NULL,
  item_type TEXT NOT NULL,
  description TEXT NOT NULL,
  quantity REAL NOT NULL,
  ordered_qty REAL NOT NULL DEFAULT 0,
  remaining_qty REAL NOT NULL,
  estimated_rate REAL NOT NULL DEFAULT 0,
  estimated_amount REAL NOT NULL DEFAULT 0,
  required_by_date TEXT,
  preferred_vendor_id TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT NOT NULL,
  updated_by TEXT,
  FOREIGN KEY (purchase_request_id)
    REFERENCES finance_purchase_requests(id),
  CHECK (
    item_type IN (
      'GOODS',
      'SERVICE',
      'ASSET',
      'EXPENSE'
    )
  ),
  CHECK (quantity > 0),
  CHECK (ordered_qty >= 0),
  CHECK (remaining_qty >= 0),
  CHECK (estimated_rate >= 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_finance_purchase_request_lines_number
  ON finance_purchase_request_lines (
    purchase_request_id,
    line_number
  );

CREATE INDEX IF NOT EXISTS ix_finance_purchase_request_lines_scope
  ON finance_purchase_request_lines (
    tenant_id,
    finance_tenant_id,
    organization_id,
    purchase_request_id
  );

CREATE TABLE IF NOT EXISTS finance_purchase_request_history (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  purchase_request_id TEXT NOT NULL,
  from_status TEXT,
  to_status TEXT NOT NULL,
  action TEXT NOT NULL,
  remarks TEXT,
  payload_json TEXT,
  created_at TEXT NOT NULL,
  created_by TEXT,
  FOREIGN KEY (purchase_request_id)
    REFERENCES finance_purchase_requests(id)
);

CREATE INDEX IF NOT EXISTS ix_finance_purchase_request_history_request
  ON finance_purchase_request_history (
    tenant_id,
    finance_tenant_id,
    organization_id,
    purchase_request_id,
    created_at
  );

CREATE TABLE IF NOT EXISTS finance_purchase_request_number_sequences (
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,
  next_number INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (
    tenant_id,
    finance_tenant_id,
    organization_id,
    financial_year_id
  )
);

ALTER TABLE finance_purchase_orders
  ADD COLUMN source_purchase_request_id TEXT;

ALTER TABLE finance_purchase_order_lines
  ADD COLUMN source_purchase_request_line_id TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS ux_finance_purchase_orders_source_request
  ON finance_purchase_orders (
    tenant_id,
    finance_tenant_id,
    organization_id,
    source_purchase_request_id
  )
  WHERE source_purchase_request_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS ix_finance_purchase_order_lines_source_request_line
  ON finance_purchase_order_lines (
    tenant_id,
    finance_tenant_id,
    organization_id,
    source_purchase_request_line_id
  )
  WHERE source_purchase_request_line_id IS NOT NULL;
