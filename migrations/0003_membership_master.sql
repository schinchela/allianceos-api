CREATE TABLE IF NOT EXISTS membership_categories (
  id TEXT PRIMARY KEY,
  category_group TEXT NOT NULL,
  category_name TEXT NOT NULL,
  category_code TEXT NOT NULL UNIQUE,
  criteria TEXT,
  entrance_fee REAL NOT NULL DEFAULT 0,
  annual_subscription REAL NOT NULL DEFAULT 0,
  represented_by TEXT,
  expert_members_allowed INTEGER,
  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  effective_from TEXT,
  effective_to TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS industry_categories (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS industry_subcategories (
  id TEXT PRIMARY KEY,
  industry_category_id TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (industry_category_id) REFERENCES industry_categories(id)
);

CREATE TABLE IF NOT EXISTS industry_activities (
  id TEXT PRIMARY KEY,
  industry_subcategory_id TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (industry_subcategory_id) REFERENCES industry_subcategories(id)
);

INSERT OR IGNORE INTO membership_categories
(id, category_group, category_name, category_code, criteria, entrance_fee, annual_subscription, represented_by, expert_members_allowed, sort_order, effective_from, created_at, updated_at)
VALUES
('cat_l1', 'Corporate Member', 'Corporate Member (Mega Scale)', 'L-1', 'Turnover exceeding Rs. 1000 Crore', 14600, 44300, 'Head or its Representative', 6, 1, date('now'), datetime('now'), datetime('now')),
('cat_l2', 'Corporate Member', 'Corporate Member (Mega Scale)', 'L-2', 'Turnover of Rs. 1000 Crore or less exceeding Rs. 500 Crore', 14600, 35500, 'Head or its Representative', 5, 2, date('now'), datetime('now'), datetime('now')),
('cat_l3', 'Corporate Member', 'Corporate Member (Very Large Scale)', 'L-3', 'Turnover exceeding Rs. 250 Crore', 14600, 26600, 'Head or its Representative', 4, 3, date('now'), datetime('now'), datetime('now')),
('cat_l4', 'Corporate Member', 'Corporate Member (Very Large Scale)', 'L-4', 'Turnover of Rs. 250 Crore or less exceeding Rs. 100 Crore', 14600, 22200, 'Head or its Representative', 4, 4, date('now'), datetime('now'), datetime('now')),
('cat_l5', 'Corporate Member', 'Corporate Member (Large Scale)', 'L-5', 'Turnover exceeding Rs. 50 Crore', 14600, 17800, 'Head or its Representative', 3, 5, date('now'), datetime('now'), datetime('now')),
('cat_l6', 'Corporate Member', 'Corporate Member (Large Scale)', 'L-6', 'Turnover of Rs. 50 Crore or less exceeding Rs. 5 Crore', 12100, 13300, 'Head or its Representative', 2, 6, date('now'), datetime('now'), datetime('now')),
('cat_m1', 'Corporate Member', 'Corporate Member (Medium Scale)', 'M-1', 'Turnover exceeding Rs. 3 Crore', 9700, 10700, 'Head or its Representative', 1, 7, date('now'), datetime('now'), datetime('now')),
('cat_m2', 'Corporate Member', 'Corporate Member (Medium Scale)', 'M-2', 'Turnover of Rs. 3 Crore or less exceeding Rs. 1 Crore', 6500, 7200, 'Head or its Representative', 0, 8, date('now'), datetime('now'), datetime('now')),
('cat_s1', 'Corporate Member', 'Corporate Member (Small Scale)', 'S-1', 'Turnover exceeding Rs. 1 Crore', 4800, 5300, 'Head or its Representative', 0, 9, date('now'), datetime('now'), datetime('now')),
('cat_s2', 'Corporate Member', 'Corporate Member (Small Scale)', 'S-2', 'Turnover of Rs. 1 Crore or less exceeding Rs. 25 lacs', 3300, 3600, 'Head or its Representative', 0, 10, date('now'), datetime('now'), datetime('now')),
('cat_s3', 'Corporate Member', 'Corporate Member (Tiny Sector)', 'S-3', 'Turnover of any amount with fixed asset/projected capital investment up to Rs. 25 lakhs', 2400, 2600, 'Head or its Representative', 0, 11, date('now'), datetime('now'), datetime('now')),
('cat_t1', 'Corporate Member', 'Corporate Member (Very Large Trade & Services)', 'T-1', 'Turnover exceeding Rs. 50 Crore', 14600, 26600, 'Head or its Representative', 4, 12, date('now'), datetime('now'), datetime('now')),
('cat_t2', 'Corporate Member', 'Corporate Member (Large Trade & Services)', 'T-2', 'Turnover exceeding Rs. 25 Crore', 14600, 17800, 'Head or its Representative', 3, 13, date('now'), datetime('now'), datetime('now')),
('cat_t3', 'Corporate Member', 'Corporate Member (Medium Trade & Services)', 'T-3', 'Turnover exceeding Rs. 8 Crore', 9700, 10700, 'Head or its Representative', 1, 14, date('now'), datetime('now'), datetime('now')),
('cat_t4', 'Corporate Member', 'Corporate Member (Medium Trade & Services)', 'T-4', 'Turnover exceeding Rs. 3 Crore', 6500, 7200, 'Head or its Representative', 0, 15, date('now'), datetime('now'), datetime('now')),
('cat_t5', 'Corporate Member', 'Corporate Member (Small Trade & Services)', 'T-5', 'Turnover exceeding Rs. 1 Crore', 3300, 3600, 'Head or its Representative', 0, 16, date('now'), datetime('now'), datetime('now')),
('cat_t6', 'Corporate Member', 'Corporate Member (Small Trade & Services)', 'T-6', 'Turnover of Rs. 1 Crore or less', 2400, 2600, 'Head or its Representative', 0, 17, date('now'), datetime('now'), datetime('now')),
('cat_f', 'Corporate Member', 'Corporate Member (Finance & Insurance)', 'F', NULL, 13000, 14300, 'Head or its Representative', 2, 18, date('now'), datetime('now'), datetime('now')),
('cat_a1', 'Affiliated Member', 'Affiliated Member', 'A-1', '50 or More Members', 8100, 8900, 'Office Bearer or Executive Committee Member', 0, 19, date('now'), datetime('now'), datetime('now')),
('cat_a2', 'Affiliated Member', 'Affiliated Member', 'A-2', 'Less than 50 members', 4800, 5300, 'Office Bearer or Executive Committee Member', 0, 20, date('now'), datetime('now'), datetime('now')),
('cat_p', 'Professional Member', 'Professional Member', 'P', NULL, 2400, 2600, 'Self', NULL, 21, date('now'), datetime('now'), datetime('now'));

INSERT OR IGNORE INTO schema_migrations
(version, applied_at)
VALUES
('0003_membership_master', datetime('now'));
