ALTER TABLE companies ADD COLUMN address_line_1 TEXT;
ALTER TABLE companies ADD COLUMN address_line_2 TEXT;
ALTER TABLE companies ADD COLUMN city TEXT;
ALTER TABLE companies ADD COLUMN state TEXT;
ALTER TABLE companies ADD COLUMN country TEXT;
ALTER TABLE companies ADD COLUMN postal_code TEXT;

INSERT OR IGNORE INTO schema_migrations
(version, applied_at)
VALUES
('0010_companies_profile', datetime('now'));