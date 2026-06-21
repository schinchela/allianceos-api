-- =====================================================
-- GOVERNANCE FIELDS
-- =====================================================

ALTER TABLE membership_applications
ADD COLUMN approved_by_user_id TEXT;

ALTER TABLE membership_applications
ADD COLUMN rejected_by_user_id TEXT;

ALTER TABLE membership_applications
ADD COLUMN rejection_reason TEXT;

-- =====================================================
-- APPLICATION NOTES
-- =====================================================

CREATE TABLE IF NOT EXISTS membership_application_notes (
  id TEXT PRIMARY KEY,

  application_id TEXT NOT NULL,

  note_text TEXT NOT NULL,

  created_by_user_id TEXT,

  created_at TEXT NOT NULL,

  FOREIGN KEY (application_id)
    REFERENCES membership_applications(id)
);

CREATE INDEX IF NOT EXISTS
idx_membership_application_notes_application
ON membership_application_notes(application_id);

-- =====================================================
-- MIGRATION RECORD
-- =====================================================

INSERT OR IGNORE INTO schema_migrations
(version, applied_at)
VALUES
('0022_membership_application_workflow', datetime('now'));