-- =========================================================
-- 0088_hr_training_program_skills.sql
-- AllianceOS HRM - Training Program Skills Mapping
-- =========================================================

CREATE TABLE IF NOT EXISTS hr_training_program_skills (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  program_id TEXT NOT NULL,
  skill_id TEXT NOT NULL,

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (program_id) REFERENCES hr_training_programs(id),
  FOREIGN KEY (skill_id) REFERENCES hr_skills(id)
);

CREATE INDEX IF NOT EXISTS idx_hr_training_program_skills_assoc
ON hr_training_program_skills (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_training_program_skills_program
ON hr_training_program_skills (association_id, program_id);

CREATE INDEX IF NOT EXISTS idx_hr_training_program_skills_skill
ON hr_training_program_skills (association_id, skill_id);