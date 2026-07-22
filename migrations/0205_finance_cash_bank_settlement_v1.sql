-- 0194 Finance Cash, Bank and Settlement v1

CREATE TABLE IF NOT EXISTS finance_cash_bank_voucher_reversals (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finance_tenant_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  voucher_type TEXT NOT NULL CHECK (
    voucher_type IN ('RECEIPT', 'PAYMENT', 'CONTRA')
  ),
  voucher_id TEXT NOT NULL,
  posting_request_id TEXT NOT NULL,
  amount REAL NOT NULL DEFAULT 0,
  reversal_reason TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  reversed_at TEXT NOT NULL,
  reversed_by TEXT,
  FOREIGN KEY (posting_request_id)
    REFERENCES finance_posting_requests(id)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_finance_cash_bank_voucher_reversal
ON finance_cash_bank_voucher_reversals (
  finance_tenant_id,
  organization_id,
  voucher_type,
  voucher_id
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_finance_cash_bank_reversal_idempotency
ON finance_cash_bank_voucher_reversals (
  finance_tenant_id,
  organization_id,
  idempotency_key
);

CREATE INDEX IF NOT EXISTS idx_finance_cash_bank_reversal_posting
ON finance_cash_bank_voucher_reversals (posting_request_id);

CREATE UNIQUE INDEX IF NOT EXISTS uq_finance_receipt_bank_reference
ON finance_receipt_vouchers (
  finance_tenant_id,
  organization_id,
  bank_reference_number
)
WHERE bank_reference_number IS NOT NULL
  AND trim(bank_reference_number) <> ''
  AND status <> 'CANCELLED';

CREATE UNIQUE INDEX IF NOT EXISTS uq_finance_payment_bank_reference
ON finance_payment_vouchers (
  finance_tenant_id,
  organization_id,
  bank_reference_number
)
WHERE bank_reference_number IS NOT NULL
  AND trim(bank_reference_number) <> ''
  AND status <> 'CANCELLED';

CREATE UNIQUE INDEX IF NOT EXISTS uq_finance_contra_bank_reference
ON finance_contra_vouchers (
  finance_tenant_id,
  organization_id,
  bank_reference_number
)
WHERE bank_reference_number IS NOT NULL
  AND trim(bank_reference_number) <> ''
  AND status <> 'CANCELLED';

CREATE INDEX IF NOT EXISTS idx_obligations_v1_open_ageing
ON obligations (
  finance_tenant_id,
  organization_id,
  obligation_type,
  status,
  due_date,
  party_id
);

CREATE INDEX IF NOT EXISTS idx_settlements_v1_unallocated
ON settlements (
  finance_tenant_id,
  organization_id,
  status,
  settlement_type,
  settlement_date,
  party_id
);

DROP VIEW IF EXISTS finance_cash_bank_activity_v1;
CREATE VIEW finance_cash_bank_activity_v1 AS
SELECT
  r.tenant_id,
  r.finance_tenant_id,
  r.organization_id,
  'RECEIPT' AS activity_type,
  r.id AS activity_id,
  r.voucher_number AS document_number,
  r.voucher_date AS activity_date,
  r.payer_party_id AS party_id,
  r.receipt_account_id AS account_id,
  r.total_amount AS amount,
  CASE WHEN x.id IS NOT NULL THEN 'REVERSED' ELSE r.status END AS status,
  r.bank_reference_number,
  r.narration,
  r.created_at
FROM finance_receipt_vouchers r
LEFT JOIN finance_cash_bank_voucher_reversals x
  ON x.voucher_type = 'RECEIPT' AND x.voucher_id = r.id
UNION ALL
SELECT
  p.tenant_id,
  p.finance_tenant_id,
  p.organization_id,
  'PAYMENT',
  p.id,
  p.voucher_number,
  p.voucher_date,
  p.payee_party_id,
  p.payment_account_id,
  p.total_amount,
  CASE WHEN x.id IS NOT NULL THEN 'REVERSED' ELSE p.status END,
  p.bank_reference_number,
  p.narration,
  p.created_at
FROM finance_payment_vouchers p
LEFT JOIN finance_cash_bank_voucher_reversals x
  ON x.voucher_type = 'PAYMENT' AND x.voucher_id = p.id
UNION ALL
SELECT
  c.tenant_id,
  c.finance_tenant_id,
  c.organization_id,
  'CONTRA',
  c.id,
  c.voucher_number,
  c.voucher_date,
  NULL,
  c.from_account_id,
  c.amount,
  CASE WHEN x.id IS NOT NULL THEN 'REVERSED' ELSE c.status END,
  c.bank_reference_number,
  c.narration,
  c.created_at
FROM finance_contra_vouchers c
LEFT JOIN finance_cash_bank_voucher_reversals x
  ON x.voucher_type = 'CONTRA' AND x.voucher_id = c.id;
