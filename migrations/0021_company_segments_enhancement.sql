ALTER TABLE company_segments
ADD COLUMN description TEXT;

ALTER TABLE company_segments
ADD COLUMN filter_json TEXT;

ALTER TABLE company_segments
ADD COLUMN is_dynamic INTEGER NOT NULL DEFAULT 1;

ALTER TABLE company_segments
ADD COLUMN created_by_user_id TEXT;

ALTER TABLE company_segments
ADD COLUMN segment_type TEXT NOT NULL DEFAULT 'CUSTOM';

CREATE INDEX IF NOT EXISTS idx_company_segments_status
ON company_segments(status);

CREATE INDEX IF NOT EXISTS idx_company_segments_type
ON company_segments(segment_type);

INSERT OR IGNORE INTO schema_migrations
(version, applied_at)
VALUES
('0021_company_segments_enhancement', datetime('now'));