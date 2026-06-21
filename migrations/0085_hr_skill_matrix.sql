-- =====================================================
-- 0085_hr_skill_matrix.sql
-- AllianceOS HRM - Skill Matrix & Competency Management
-- =====================================================

CREATE TABLE IF NOT EXISTS hr_skills (
    id TEXT PRIMARY KEY,
    association_id TEXT NOT NULL,

    skill_code TEXT,
    skill_name TEXT NOT NULL,
    skill_category TEXT,
    description TEXT,

    is_active INTEGER NOT NULL DEFAULT 1,

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_hr_skills_assoc
ON hr_skills(association_id);

CREATE INDEX IF NOT EXISTS idx_hr_skills_active
ON hr_skills(association_id, is_active);

-- =====================================================

CREATE TABLE IF NOT EXISTS hr_employee_skills (
    id TEXT PRIMARY KEY,
    association_id TEXT NOT NULL,

    employee_id TEXT NOT NULL,
    skill_id TEXT NOT NULL,

    current_level INTEGER NOT NULL DEFAULT 1,
    target_level INTEGER NOT NULL DEFAULT 1,

    acquired_date TEXT,
    expiry_date TEXT,

    source_type TEXT DEFAULT 'MANUAL',

    remarks TEXT,

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY(skill_id)
        REFERENCES hr_skills(id)
);

CREATE INDEX IF NOT EXISTS idx_hr_employee_skills_assoc
ON hr_employee_skills(association_id);

CREATE INDEX IF NOT EXISTS idx_hr_employee_skills_employee
ON hr_employee_skills(association_id, employee_id);

CREATE INDEX IF NOT EXISTS idx_hr_employee_skills_skill
ON hr_employee_skills(association_id, skill_id);

-- =====================================================

CREATE TABLE IF NOT EXISTS hr_skill_assessments (
    id TEXT PRIMARY KEY,
    association_id TEXT NOT NULL,

    employee_skill_id TEXT NOT NULL,

    assessment_date TEXT NOT NULL,

    assessor_id TEXT,

    previous_level INTEGER,
    assessed_level INTEGER NOT NULL,

    comments TEXT,

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY(employee_skill_id)
        REFERENCES hr_employee_skills(id)
);

CREATE INDEX IF NOT EXISTS idx_hr_skill_assessments_assoc
ON hr_skill_assessments(association_id);

CREATE INDEX IF NOT EXISTS idx_hr_skill_assessments_skill
ON hr_skill_assessments(association_id, employee_skill_id);