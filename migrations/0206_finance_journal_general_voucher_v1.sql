PRAGMA foreign_keys = OFF;

CREATE TABLE finance_journal_vouchers_v1 (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  financial_year_id TEXT NOT NULL,
  voucher_number TEXT,
  voucher_date TEXT NOT NULL,
  reference_number TEXT,
  narration TEXT,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (
    status IN ('DRAFT', 'VALIDATED', 'POSTED', 'REVERSED', 'CANCELLED')
  ),
  total_debit REAL NOT NULL DEFAULT 0,
  total_credit REAL NOT NULL DEFAULT 0,
  difference REAL NOT NULL DEFAULT 0,
  posting_request_id TEXT,
  posted_at TEXT,
  posted_by TEXT,
  cancelled_at TEXT,
  cancelled_by TEXT,
  cancellation_reason TEXT,
  reversed_at TEXT,
  reversed_by TEXT,
  reversal_reason TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by TEXT,
  deleted_at TEXT,
  deleted_by TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (finance_tenant_id) REFERENCES finance_tenants(id),
  FOREIGN KEY (organization_id) REFERENCES finance_organizations(id),
  FOREIGN KEY (financial_year_id) REFERENCES finance_financial_years(id),
  FOREIGN KEY (posting_request_id) REFERENCES finance_posting_requests(id)
);

INSERT INTO finance_journal_vouchers_v1 (
  id, tenant_id, finance_tenant_id, organization_id, financial_year_id,
  voucher_number, voucher_date, reference_number, narration, status,
  total_debit, total_credit, difference, posting_request_id,
  posted_at, posted_by, cancelled_at, cancelled_by, cancellation_reason,
  reversed_at, reversed_by, reversal_reason,
  created_at, created_by, updated_at, updated_by,
  deleted_at, deleted_by, version
)
SELECT
  id, tenant_id, finance_tenant_id, organization_id, financial_year_id,
  voucher_number, voucher_date, reference_number, narration, status,
  total_debit, total_credit, difference, posting_request_id,
  posted_at, posted_by, cancelled_at, cancelled_by, cancellation_reason,
  NULL, NULL, NULL,
  created_at, created_by, updated_at, updated_by,
  deleted_at, deleted_by, version
FROM finance_journal_vouchers;

DROP TABLE finance_journal_vouchers;
ALTER TABLE finance_journal_vouchers_v1 RENAME TO finance_journal_vouchers;

CREATE INDEX IF NOT EXISTS idx_fjv_tenant_org
ON finance_journal_vouchers (finance_tenant_id, organization_id);

CREATE INDEX IF NOT EXISTS idx_fjv_financial_year
ON finance_journal_vouchers (
  finance_tenant_id, organization_id, financial_year_id
);

CREATE INDEX IF NOT EXISTS idx_fjv_status
ON finance_journal_vouchers (
  finance_tenant_id, organization_id, status
);

CREATE INDEX IF NOT EXISTS idx_fjv_voucher_date
ON finance_journal_vouchers (
  finance_tenant_id, organization_id, voucher_date
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_fjv_voucher_number
ON finance_journal_vouchers (
  finance_tenant_id, organization_id, voucher_number
)
WHERE voucher_number IS NOT NULL AND trim(voucher_number) <> '';

CREATE INDEX IF NOT EXISTS idx_fjv_posting_request
ON finance_journal_vouchers (
  finance_tenant_id, organization_id, posting_request_id
);

CREATE INDEX IF NOT EXISTS idx_fjv_reference_number
ON finance_journal_vouchers (
  finance_tenant_id, organization_id, reference_number
)
WHERE reference_number IS NOT NULL AND trim(reference_number) <> '';

PRAGMA foreign_keys = ON;
