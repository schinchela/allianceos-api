CREATE TABLE IF NOT EXISTS hr_recruitment_email_templates (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  template_code TEXT NOT NULL,
  template_name TEXT NOT NULL,
  template_type TEXT NOT NULL,

  subject TEXT NOT NULL,
  body TEXT NOT NULL,

  is_active INTEGER NOT NULL DEFAULT 1,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_hr_recruitment_email_templates_association
ON hr_recruitment_email_templates (association_id);

CREATE INDEX IF NOT EXISTS idx_hr_recruitment_email_templates_type
ON hr_recruitment_email_templates (association_id, template_type);