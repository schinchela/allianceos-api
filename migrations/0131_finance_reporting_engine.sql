-- ==========================================================
-- AllianceOS Finance
-- Reporting Engine
-- Migration: 0131_finance_reporting_engine.sql
-- ==========================================================

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS finance_report_runs
(
    id TEXT PRIMARY KEY,

    tenant_id TEXT NOT NULL,
    finance_tenant_id TEXT NOT NULL,
    organization_id TEXT NOT NULL,

    report_code TEXT NOT NULL,
    report_name TEXT NOT NULL,

    from_date TEXT,
    to_date TEXT,
    financial_year_id TEXT,

    filters_json TEXT,
    result_json TEXT,

    status TEXT NOT NULL DEFAULT 'GENERATED'
        CHECK(status IN ('GENERATED', 'FAILED')),

    generated_at TEXT NOT NULL,
    generated_by TEXT,

    failure_reason TEXT,

    version INTEGER NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_fin_report_runs_org
ON finance_report_runs(organization_id, report_code, generated_at);

CREATE INDEX IF NOT EXISTS idx_fin_report_runs_fy
ON finance_report_runs(organization_id, financial_year_id);