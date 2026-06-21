CREATE TABLE IF NOT EXISTS industry_categories (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,

  category_code TEXT NOT NULL,
  category_name TEXT NOT NULL,
  description TEXT,

  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  FOREIGN KEY (association_id) REFERENCES associations(id)
);

CREATE TABLE IF NOT EXISTS industry_subcategories (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,
  industry_category_id TEXT NOT NULL,

  subcategory_code TEXT NOT NULL,
  subcategory_name TEXT NOT NULL,
  description TEXT,

  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  FOREIGN KEY (association_id) REFERENCES associations(id),
  FOREIGN KEY (industry_category_id) REFERENCES industry_categories(id)
);

CREATE TABLE IF NOT EXISTS industry_activities (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,
  industry_subcategory_id TEXT NOT NULL,

  activity_code TEXT NOT NULL,
  activity_name TEXT NOT NULL,
  description TEXT,

  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  FOREIGN KEY (association_id) REFERENCES associations(id),
  FOREIGN KEY (industry_subcategory_id) REFERENCES industry_subcategories(id)
);

-- Repair legacy industry master tables created in 0003_membership_master.
ALTER TABLE industry_categories ADD COLUMN association_id TEXT;
ALTER TABLE industry_categories ADD COLUMN category_code TEXT;
ALTER TABLE industry_categories ADD COLUMN category_name TEXT;
UPDATE industry_categories SET category_code = code WHERE category_code IS NULL AND code IS NOT NULL;
UPDATE industry_categories SET category_name = name WHERE category_name IS NULL AND name IS NOT NULL;

ALTER TABLE industry_subcategories ADD COLUMN association_id TEXT;
ALTER TABLE industry_subcategories ADD COLUMN subcategory_code TEXT;
ALTER TABLE industry_subcategories ADD COLUMN subcategory_name TEXT;
UPDATE industry_subcategories SET subcategory_code = code WHERE subcategory_code IS NULL AND code IS NOT NULL;
UPDATE industry_subcategories SET subcategory_name = name WHERE subcategory_name IS NULL AND name IS NOT NULL;

ALTER TABLE industry_activities ADD COLUMN association_id TEXT;
ALTER TABLE industry_activities ADD COLUMN activity_code TEXT;
ALTER TABLE industry_activities ADD COLUMN activity_name TEXT;
UPDATE industry_activities SET activity_code = code WHERE activity_code IS NULL AND code IS NOT NULL;
UPDATE industry_activities SET activity_name = name WHERE activity_name IS NULL AND name IS NOT NULL;


CREATE UNIQUE INDEX IF NOT EXISTS uq_industry_categories_code
ON industry_categories(association_id, category_code);

CREATE UNIQUE INDEX IF NOT EXISTS uq_industry_subcategories_code
ON industry_subcategories(association_id, subcategory_code);

CREATE UNIQUE INDEX IF NOT EXISTS uq_industry_activities_code
ON industry_activities(association_id, activity_code);


CREATE INDEX IF NOT EXISTS idx_industry_categories_association
ON industry_categories(association_id);

CREATE INDEX IF NOT EXISTS idx_industry_subcategories_category
ON industry_subcategories(industry_category_id);

CREATE INDEX IF NOT EXISTS idx_industry_activities_subcategory
ON industry_activities(industry_subcategory_id);

INSERT OR IGNORE INTO industry_categories
(id, association_id, category_code, category_name, description, is_active, sort_order, created_at, updated_at)
VALUES
('indcat_mfg', 'assoc_utkal_chamber', 'MFG', 'Manufacturing', 'Manufacturing and industrial production', 1, 10, datetime('now'), datetime('now')),
('indcat_ser', 'assoc_utkal_chamber', 'SER', 'Services', 'Service sector businesses', 1, 20, datetime('now'), datetime('now')),
('indcat_trd', 'assoc_utkal_chamber', 'TRD', 'Trade', 'Trading, distribution and wholesale businesses', 1, 30, datetime('now'), datetime('now')),
('indcat_inf', 'assoc_utkal_chamber', 'INF', 'Infrastructure', 'Infrastructure and construction sector', 1, 40, datetime('now'), datetime('now')),
('indcat_tec', 'assoc_utkal_chamber', 'TEC', 'Technology', 'Technology and IT enabled businesses', 1, 50, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO industry_subcategories
(id, association_id, industry_category_id, subcategory_code, subcategory_name, description, is_active, sort_order, created_at, updated_at)
VALUES
('indsub_steel', 'assoc_utkal_chamber', 'indcat_mfg', 'MFG-STL', 'Steel', 'Steel and allied manufacturing', 1, 10, datetime('now'), datetime('now')),
('indsub_cement', 'assoc_utkal_chamber', 'indcat_mfg', 'MFG-CEM', 'Cement', 'Cement and building materials', 1, 20, datetime('now'), datetime('now')),
('indsub_textiles', 'assoc_utkal_chamber', 'indcat_mfg', 'MFG-TXT', 'Textiles', 'Textile and apparel manufacturing', 1, 30, datetime('now'), datetime('now')),
('indsub_banking', 'assoc_utkal_chamber', 'indcat_ser', 'SER-BNK', 'Banking', 'Banking and financial services', 1, 10, datetime('now'), datetime('now')),
('indsub_healthcare', 'assoc_utkal_chamber', 'indcat_ser', 'SER-HLT', 'Healthcare', 'Healthcare and medical services', 1, 20, datetime('now'), datetime('now')),
('indsub_logistics', 'assoc_utkal_chamber', 'indcat_trd', 'TRD-LOG', 'Logistics', 'Logistics, transportation and warehousing', 1, 10, datetime('now'), datetime('now')),
('indsub_construction', 'assoc_utkal_chamber', 'indcat_inf', 'INF-CON', 'Construction', 'Construction and infrastructure development', 1, 10, datetime('now'), datetime('now')),
('indsub_itservices', 'assoc_utkal_chamber', 'indcat_tec', 'TEC-ITS', 'IT Services', 'Information technology services', 1, 10, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO industry_activities
(id, association_id, industry_subcategory_id, activity_code, activity_name, description, is_active, sort_order, created_at, updated_at)
VALUES
('indact_steel_rolling', 'assoc_utkal_chamber', 'indsub_steel', 'STL-ROLL', 'Steel Rolling', 'Steel rolling mills', 1, 10, datetime('now'), datetime('now')),
('indact_steel_trading', 'assoc_utkal_chamber', 'indsub_steel', 'STL-TRADE', 'Steel Trading', 'Steel trading and distribution', 1, 20, datetime('now'), datetime('now')),
('indact_steel_fabrication', 'assoc_utkal_chamber', 'indsub_steel', 'STL-FAB', 'Steel Fabrication', 'Steel fabrication units', 1, 30, datetime('now'), datetime('now')),
('indact_cement_manufacturing', 'assoc_utkal_chamber', 'indsub_cement', 'CEM-MFG', 'Cement Manufacturing', 'Cement production units', 1, 10, datetime('now'), datetime('now')),
('indact_banking_services', 'assoc_utkal_chamber', 'indsub_banking', 'BNK-SERV', 'Banking Services', 'Commercial banking services', 1, 10, datetime('now'), datetime('now')),
('indact_hospital', 'assoc_utkal_chamber', 'indsub_healthcare', 'HLT-HOSP', 'Hospital', 'Hospital and clinical services', 1, 10, datetime('now'), datetime('now')),
('indact_logistics_freight', 'assoc_utkal_chamber', 'indsub_logistics', 'LOG-FRT', 'Freight Forwarding', 'Freight forwarding and logistics', 1, 10, datetime('now'), datetime('now')),
('indact_construction_civil', 'assoc_utkal_chamber', 'indsub_construction', 'CON-CIVIL', 'Civil Construction', 'Civil construction projects', 1, 10, datetime('now'), datetime('now')),
('indact_it_software', 'assoc_utkal_chamber', 'indsub_itservices', 'IT-SWDEV', 'Software Development', 'Software product and service development', 1, 10, datetime('now'), datetime('now')),
('indact_it_cloud', 'assoc_utkal_chamber', 'indsub_itservices', 'IT-CLOUD', 'Cloud Services', 'Cloud and managed IT services', 1, 20, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO schema_migrations
(version, applied_at)
VALUES
('0018_industry_master', datetime('now'));