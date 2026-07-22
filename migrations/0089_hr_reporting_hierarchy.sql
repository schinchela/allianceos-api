-- =====================================================
-- HR Reporting Hierarchy
-- =====================================================

CREATE TABLE IF NOT EXISTS hr_reporting_relationships (
    id TEXT PRIMARY KEY,

    association_id TEXT NOT NULL,

    employee_id TEXT NOT NULL,
    manager_id TEXT NOT NULL,

    relationship_type TEXT NOT NULL DEFAULT 'DIRECT',

    effective_from TEXT NOT NULL,
    effective_to TEXT,

    is_primary INTEGER NOT NULL DEFAULT 1,
    is_active INTEGER NOT NULL DEFAULT 1,

    remarks TEXT,

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_hr_reporting_rel_assoc
ON hr_reporting_relationships(association_id);

CREATE INDEX IF NOT EXISTS idx_hr_reporting_rel_employee
ON hr_reporting_relationships(association_id, employee_id);

CREATE INDEX IF NOT EXISTS idx_hr_reporting_rel_manager
ON hr_reporting_relationships(association_id, manager_id);

CREATE INDEX IF NOT EXISTS idx_hr_reporting_rel_active
ON hr_reporting_relationships(association_id, is_active);