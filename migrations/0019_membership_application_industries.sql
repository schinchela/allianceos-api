ALTER TABLE membership_applications
ADD COLUMN industry_category_id TEXT;

ALTER TABLE membership_applications
ADD COLUMN industry_subcategory_id TEXT;

ALTER TABLE membership_applications
ADD COLUMN industry_activity_id TEXT;

CREATE INDEX IF NOT EXISTS idx_membership_applications_industry_category
ON membership_applications(industry_category_id);

CREATE INDEX IF NOT EXISTS idx_membership_applications_industry_subcategory
ON membership_applications(industry_subcategory_id);

CREATE INDEX IF NOT EXISTS idx_membership_applications_industry_activity
ON membership_applications(industry_activity_id);

INSERT OR IGNORE INTO schema_migrations
(version, applied_at)
VALUES
('0019_membership_application_industries', datetime('now'));