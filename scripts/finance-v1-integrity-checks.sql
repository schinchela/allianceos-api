SELECT 'unbalanced_posting_requests' AS check_name, COUNT(*) AS issue_count
FROM finance_posting_requests
WHERE status = 'POSTED'
  AND ABS(COALESCE(total_debit, 0) - COALESCE(total_credit, 0)) > 0.005;

SELECT 'posted_sales_without_posting_request' AS check_name, COUNT(*) AS issue_count
FROM finance_sales_invoices
WHERE status = 'POSTED'
  AND posting_request_id IS NULL;

SELECT 'posted_purchase_without_posting_request' AS check_name, COUNT(*) AS issue_count
FROM finance_purchase_invoices
WHERE status = 'POSTED'
  AND posting_request_id IS NULL;

SELECT 'posted_journals_without_posting_request' AS check_name, COUNT(*) AS issue_count
FROM finance_journal_vouchers
WHERE status = 'POSTED'
  AND posting_request_id IS NULL;

SELECT 'invalid_obligation_balances' AS check_name, COUNT(*) AS issue_count
FROM obligations
WHERE settled_amount < -0.005
   OR outstanding_amount < -0.005
   OR settled_amount - original_amount > 0.005
   OR outstanding_amount - original_amount > 0.005
   OR ABS((settled_amount + outstanding_amount) - original_amount) > 0.01;

SELECT 'duplicate_active_note_executions' AS check_name, COUNT(*) AS issue_count
FROM (
  SELECT finance_tenant_id, organization_id, note_kind, note_id, COUNT(*) AS row_count
  FROM finance_note_adjustment_executions
  WHERE status = 'EXECUTED'
  GROUP BY finance_tenant_id, organization_id, note_kind, note_id
  HAVING COUNT(*) > 1
);

SELECT 'posted_credit_notes_pending_execution' AS check_name, COUNT(*) AS issue_count
FROM finance_credit_notes n
WHERE n.status = 'POSTED'
  AND n.original_document_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM finance_note_adjustment_executions e
    WHERE e.finance_tenant_id = n.finance_tenant_id
      AND e.organization_id = n.organization_id
      AND e.note_kind = 'CREDIT_NOTE'
      AND e.note_id = n.id
      AND e.status = 'EXECUTED'
  );

SELECT 'posted_debit_notes_pending_execution' AS check_name, COUNT(*) AS issue_count
FROM finance_debit_notes n
WHERE n.status = 'POSTED'
  AND n.original_document_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM finance_note_adjustment_executions e
    WHERE e.finance_tenant_id = n.finance_tenant_id
      AND e.organization_id = n.organization_id
      AND e.note_kind = 'DEBIT_NOTE'
      AND e.note_id = n.id
      AND e.status = 'EXECUTED'
  );
