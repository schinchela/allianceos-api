CREATE TABLE IF NOT EXISTS company_segments (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  segment_name TEXT NOT NULL,

  industry_category_id TEXT,
  industry_subcategory_id TEXT,
  industry_activity_id TEXT,

  status TEXT,
  
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_company_segments_association
ON company_segments(association_id);

INSERT OR IGNORE INTO schema_migrations
(version, applied_at)
VALUES
('0020_company_segments', datetime('now'));