CREATE TABLE IF NOT EXISTS finance_sales_feature_settings (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  feature_code TEXT NOT NULL,
  is_enabled INTEGER NOT NULL DEFAULT 1,
  lifecycle_config TEXT,
  rule_config TEXT,
  created_at TEXT NOT NULL,
  created_by TEXT,
  updated_at TEXT,
  updated_by TEXT,
  UNIQUE (finance_tenant_id, organization_id, feature_code)
);

CREATE TABLE IF NOT EXISTS finance_sales_events (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  document_type TEXT NOT NULL,
  document_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  event_payload TEXT,
  created_at TEXT NOT NULL,
  created_by TEXT
);

INSERT OR IGNORE INTO finance_sales_feature_settings (
  id,
  tenant_id,
  finance_tenant_id,
  organization_id,
  feature_code,
  is_enabled,
  lifecycle_config,
  rule_config,
  created_at
)
VALUES
(
  'sales_feature_quotation_default',
  'GLOBAL',
  'GLOBAL',
  'GLOBAL',
  'QUOTATION',
  1,
  '{"statuses":["DRAFT","SENT","COUNTERED","ACCEPTED","REJECTED","CONVERTED","CANCELLED"],"transitions":{"DRAFT":["SENT","CANCELLED"],"SENT":["COUNTERED","ACCEPTED","REJECTED","CANCELLED"],"COUNTERED":["SENT","ACCEPTED","REJECTED","CANCELLED"],"ACCEPTED":["CONVERTED"],"REJECTED":[],"CONVERTED":[],"CANCELLED":[]}}',
  '{"allowDirectQuotationToInvoice":true,"requireValidUntil":false}',
  datetime('now')
);