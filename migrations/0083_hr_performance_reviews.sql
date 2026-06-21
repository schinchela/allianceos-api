-- =====================================================
-- HRM PERFORMANCE REVIEWS
-- Migration: 0083_hr_performance_reviews.sql
-- =====================================================

CREATE TABLE IF NOT EXISTS hr_manager_reviews (
    id TEXT PRIMARY KEY,

    association_id TEXT NOT NULL,

    self_appraisal_id TEXT NOT NULL,
    cycle_id TEXT NOT NULL,
    employee_id TEXT NOT NULL,

    manager_id TEXT,

    leadership_score REAL DEFAULT 0,
    productivity_score REAL DEFAULT 0,
    quality_score REAL DEFAULT 0,
    teamwork_score REAL DEFAULT 0,
    communication_score REAL DEFAULT 0,

    overall_score REAL DEFAULT 0,
    overall_rating TEXT,

    strengths TEXT,
    improvement_areas TEXT,
    manager_comments TEXT,

    status TEXT DEFAULT 'DRAFT',

    reviewed_at TEXT,

    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_mgr_reviews_assoc
ON hr_manager_reviews(association_id);

CREATE INDEX IF NOT EXISTS idx_mgr_reviews_employee
ON hr_manager_reviews(employee_id);

CREATE INDEX IF NOT EXISTS idx_mgr_reviews_cycle
ON hr_manager_reviews(cycle_id);

CREATE INDEX IF NOT EXISTS idx_mgr_reviews_status
ON hr_manager_reviews(status);

-- =====================================================

CREATE TABLE IF NOT EXISTS hr_hr_reviews (
    id TEXT PRIMARY KEY,

    association_id TEXT NOT NULL,

    manager_review_id TEXT NOT NULL,
    cycle_id TEXT NOT NULL,
    employee_id TEXT NOT NULL,

    hr_reviewer_id TEXT,

    final_score REAL DEFAULT 0,
    final_rating TEXT,

    compensation_recommendation TEXT,
    promotion_recommendation TEXT,
    training_recommendation TEXT,

    hr_comments TEXT,

    status TEXT DEFAULT 'DRAFT',

    reviewed_at TEXT,

    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_hr_reviews_assoc
ON hr_hr_reviews(association_id);

CREATE INDEX IF NOT EXISTS idx_hr_reviews_employee
ON hr_hr_reviews(employee_id);

CREATE INDEX IF NOT EXISTS idx_hr_reviews_cycle
ON hr_hr_reviews(cycle_id);

CREATE INDEX IF NOT EXISTS idx_hr_reviews_status
ON hr_hr_reviews(status);