-- ===========================================================
-- AllianceOS Finance
-- Opening Balance Engine
-- Migration: 0128_finance_opening_balance_engine.sql
-- ===========================================================

PRAGMA foreign_keys = ON;

-- ===========================================================
-- Opening Balance Batch
-- ===========================================================

CREATE TABLE IF NOT EXISTS finance_opening_balance_batches
(
    id TEXT PRIMARY KEY,

    tenant_id TEXT NOT NULL,
    organization_id TEXT NOT NULL,

    financial_year_id TEXT NOT NULL,

    batch_number TEXT NOT NULL,

    status TEXT NOT NULL DEFAULT 'DRAFT'
        CHECK(status IN
        (
            'DRAFT',
            'VALIDATED',
            'POSTED',
            'CANCELLED'
        )),

    total_debit NUMERIC NOT NULL DEFAULT 0,

    total_credit NUMERIC NOT NULL DEFAULT 0,

    difference NUMERIC NOT NULL DEFAULT 0,

    remarks TEXT,

    validated_at TEXT,
    validated_by TEXT,

    posted_at TEXT,
    posted_by TEXT,

    created_at TEXT NOT NULL,
    created_by TEXT,

    updated_at TEXT,
    updated_by TEXT,

    deleted_at TEXT,
    deleted_by TEXT,

    version INTEGER NOT NULL DEFAULT 1
);

CREATE UNIQUE INDEX IF NOT EXISTS
idx_fin_ob_batch_unique
ON finance_opening_balance_batches
(
    organization_id,
    financial_year_id
);

CREATE INDEX IF NOT EXISTS
idx_fin_ob_batch_status
ON finance_opening_balance_batches(status);

CREATE INDEX IF NOT EXISTS
idx_fin_ob_batch_fy
ON finance_opening_balance_batches(financial_year_id);

-- ===========================================================
-- Opening Balance Lines
-- ===========================================================

CREATE TABLE IF NOT EXISTS finance_opening_balance_lines
(
    id TEXT PRIMARY KEY,

    batch_id TEXT NOT NULL,

    account_id TEXT NOT NULL,

    debit NUMERIC NOT NULL DEFAULT 0,

    credit NUMERIC NOT NULL DEFAULT 0,

    remarks TEXT,

    created_at TEXT NOT NULL,
    created_by TEXT,

    updated_at TEXT,
    updated_by TEXT,

    version INTEGER NOT NULL DEFAULT 1,

    FOREIGN KEY(batch_id)
        REFERENCES finance_opening_balance_batches(id)
        ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS
idx_fin_ob_lines_batch
ON finance_opening_balance_lines(batch_id);

CREATE INDEX IF NOT EXISTS
idx_fin_ob_lines_account
ON finance_opening_balance_lines(account_id);

-- ===========================================================
-- Engine Events (future use)
-- ===========================================================

CREATE TABLE IF NOT EXISTS finance_opening_balance_events
(
    id TEXT PRIMARY KEY,

    batch_id TEXT NOT NULL,

    event_name TEXT NOT NULL,

    event_payload TEXT,

    occurred_at TEXT NOT NULL,

    occurred_by TEXT,

    FOREIGN KEY(batch_id)
        REFERENCES finance_opening_balance_batches(id)
        ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS
idx_fin_ob_events_batch
ON finance_opening_balance_events(batch_id);

CREATE INDEX IF NOT EXISTS
idx_fin_ob_events_name
ON finance_opening_balance_events(event_name);