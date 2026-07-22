.mode csv
.headers off
SELECT id FROM finance_purchase_invoices WHERE status <> 'POSTED' ORDER BY created_at DESC LIMIT 1;
