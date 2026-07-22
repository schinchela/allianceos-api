-- ==========================================================
-- AllianceOS Finance
-- Ledger Engine
-- ==========================================================

PRAGMA foreign_keys =ON;

-------------------------------------------------------------
-- Ledger Entries
-------------------------------------------------------------

CREATE TABLE IF NOT EXISTS finance_ledger_entries
(
    id TEXT PRIMARY KEY,

    tenant_id TEXT NOT NULL,
    finance_tenant_id TEXT NOT NULL,
    organization_id TEXT NOT NULL,

    posting_request_id TEXT NOT NULL,

    account_id TEXT NOT NULL,

    party_id TEXT,

    financial_year_id TEXT NOT NULL,

    accounting_period_id TEXT,

    transaction_date TEXT NOT NULL,

    reference_number TEXT,

    narration TEXT,

    debit NUMERIC NOT NULL DEFAULT 0,

    credit NUMERIC NOT NULL DEFAULT 0,

    running_balance NUMERIC NOT NULL DEFAULT 0,

    reversed_entry_id TEXT,

    is_reversal INTEGER NOT NULL DEFAULT 0,

    created_at TEXT NOT NULL,
    created_by TEXT,

    updated_at TEXT,
    updated_by TEXT,

    deleted_at TEXT,
    deleted_by TEXT,

    version INTEGER NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_fin_led_acc
ON finance_ledger_entries
(
    organization_id,
    account_id,
    transaction_date
);

CREATE INDEX IF NOT EXISTS idx_fin_led_posting
ON finance_ledger_entries
(
    posting_request_id
);

CREATE INDEX IF NOT EXISTS idx_fin_led_party
ON finance_ledger_entries
(
    organization_id,
    party_id
);

-------------------------------------------------------------
-- Daily Account Balances
-------------------------------------------------------------

CREATE TABLE IF NOT EXISTS finance_ledger_daily_balances
(
    id TEXT PRIMARY KEY,

    tenant_id TEXT NOT NULL,

    finance_tenant_id TEXT NOT NULL,

    organization_id TEXT NOT NULL,

    account_id TEXT NOT NULL,

    balance_date TEXT NOT NULL,

    total_debit NUMERIC NOT NULL DEFAULT 0,

    total_credit NUMERIC NOT NULL DEFAULT 0,

    closing_balance NUMERIC NOT NULL DEFAULT 0,

    created_at TEXT NOT NULL,

    updated_at TEXT,

    version INTEGER NOT NULL DEFAULT 1
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_fin_daily_balance
ON finance_ledger_daily_balances
(
    organization_id,
    account_id,
    balance_date
);

-------------------------------------------------------------
-- Ledger Events
-------------------------------------------------------------

CREATE TABLE IF NOT EXISTS finance_ledger_events
(
    id TEXT PRIMARY KEY,

    ledger_entry_id TEXT NOT NULL,

    event_name TEXT NOT NULL,

    event_payload TEXT,

    occurred_at TEXT NOT NULL,

    occurred_by TEXT
);

CREATE INDEX IF NOT EXISTS idx_fin_ledger_events
ON finance_ledger_events
(
    ledger_entry_id
);