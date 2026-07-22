-- AllianceOS Finance v2
-- Auditable lifecycle metadata for immutable statutory snapshots.

ALTER TABLE finance_transaction_statutory_snapshots ADD COLUMN status_changed_at TEXT;
ALTER TABLE finance_transaction_statutory_snapshots ADD COLUMN status_changed_by TEXT;
ALTER TABLE finance_transaction_statutory_snapshots ADD COLUMN status_change_reason TEXT;
ALTER TABLE finance_transaction_statutory_snapshots ADD COLUMN superseded_by_document_type TEXT;
ALTER TABLE finance_transaction_statutory_snapshots ADD COLUMN superseded_by_document_id TEXT;

CREATE INDEX IF NOT EXISTS idx_fin_txn_stat_snapshot_history
  ON finance_transaction_statutory_snapshots (
    tenant_id,
    finance_tenant_id,
    organization_id,
    document_type,
    document_id,
    created_at
  );

CREATE INDEX IF NOT EXISTS idx_fin_txn_stat_snapshot_superseded_by
  ON finance_transaction_statutory_snapshots (
    superseded_by_document_type,
    superseded_by_document_id
  );
