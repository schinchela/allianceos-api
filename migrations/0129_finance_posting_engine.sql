-- ===========================================================
-- AllianceOS Finance
-- Posting Engine
-- Migration: 0129_finance_posting_engine.sql
-- ===========================================================

PRAGMA foreign_keys = ON;

-- ===========================================================
-- Posting Requests
-- ===========================================================

CREATE TABLE IF NOT EXISTS finance_posting_requests
(
    id TEXT PRIMARY KEY,

    tenant_id TEXT NOT NULL,
    finance_tenant_id TEXT NOT NULL,
    organization_id TEXT NOT NULL,

    source_engine TEXT NOT NULL,
    source_type TEXT NOT NULL,
    source_id TEXT NOT NULL,

    posting_date TEXT NOT NULL,
    financial_year_id TEXT NOT NULL,
    accounting_period_id TEXT,

    reference_number TEXT,
    narration TEXT,

    status TEXT NOT NULL DEFAULT 'DRAFT'
        CHECK(status IN
        (
            'DRAFT',
            'VALIDATED',
            'POSTED',
            'FAILED',
            'REVERSED',
            'CANCELLED'
        )),

    total_debit NUMERIC NOT NULL DEFAULT 0,
    total_credit NUMERIC NOT NULL DEFAULT 0,
    difference NUMERIC NOT NULL DEFAULT 0,

    failure_reason TEXT,

    validated_at TEXT,
    validated_by TEXT,

    posted_at TEXT,
    posted_by TEXT,

    reversed_at TEXT,
    reversed_by TEXT,
    reversal_reason TEXT,

    created_at TEXT NOT NULL,
    created_by TEXT,

    updated_at TEXT,
    updated_by TEXT,

    deleted_at TEXT,
    deleted_by TEXT,

    version INTEGER NOT NULL DEFAULT 1
);

CREATE UNIQUE INDEX IF NOT EXISTS
idx_fin_posting_source_unique
ON finance_posting_requests
(
    organization_id,
    source_engine,
    source_type,
    source_id
)
WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS
idx_fin_posting_org_status
ON finance_posting_requests
(
    organization_id,
    status
);

CREATE INDEX IF NOT EXISTS
idx_fin_posting_date
ON finance_posting_requests
(
    organization_id,
    posting_date
);

-- ===========================================================
-- Posting Lines
-- ===========================================================

CREATE TABLE IF NOT EXISTS finance_posting_lines
(
    id TEXT PRIMARY KEY,

    posting_request_id TEXT NOT NULL,

    account_id TEXT NOT NULL,

    party_id TEXT,

    debit NUMERIC NOT NULL DEFAULT 0,
    credit NUMERIC NOT NULL DEFAULT 0,

    line_narration TEXT,

    source_line_id TEXT,

    sequence_number INTEGER NOT NULL DEFAULT 10,

    created_at TEXT NOT NULL,
    created_by TEXT,

    updated_at TEXT,
    updated_by TEXT,

    version INTEGER NOT NULL DEFAULT 1,

    FOREIGN KEY(posting_request_id)
        REFERENCES finance_posting_requests(id)
        ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS
idx_fin_posting_lines_request
ON finance_posting_lines(posting_request_id);

CREATE INDEX IF NOT EXISTS
idx_fin_posting_lines_account
ON finance_posting_lines(account_id);

CREATE INDEX IF NOT EXISTS
idx_fin_posting_lines_party
ON finance_posting_lines(party_id);

-- ===========================================================
-- Posting Events
-- ===========================================================

CREATE TABLE IF NOT EXISTS finance_posting_events
(
    id TEXT PRIMARY KEY,

    posting_request_id TEXT NOT NULL,

    event_name TEXT NOT NULL,

    event_payload TEXT,

    occurred_at TEXT NOT NULL,

    occurred_by TEXT,

    FOREIGN KEY(posting_request_id)
        REFERENCES finance_posting_requests(id)
        ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS
idx_fin_posting_events_request
ON finance_posting_events(posting_request_id);

CREATE INDEX IF NOT EXISTS
idx_fin_posting_events_name
ON finance_posting_events(event_name);