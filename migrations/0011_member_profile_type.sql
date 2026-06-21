ALTER TABLE companies ADD COLUMN member_profile_type TEXT DEFAULT 'COMPANY';
ALTER TABLE companies ADD COLUMN firm_type TEXT;
ALTER TABLE companies ADD COLUMN professional_type TEXT;
ALTER TABLE companies ADD COLUMN individual_name TEXT;

INSERT OR IGNORE INTO schema_migrations
(version, applied_at)
VALUES
('0011_member_profile_type', datetime('now'));