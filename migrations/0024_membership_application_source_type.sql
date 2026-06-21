ALTER TABLE membership_applications
ADD COLUMN source_type TEXT DEFAULT 'INTERNAL';

INSERT OR IGNORE INTO schema_migrations
(version, applied_at)
VALUES
('0024_membership_application_source_type', datetime('now'));