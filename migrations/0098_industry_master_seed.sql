INSERT OR IGNORE INTO industry_activities
(id,industry_subcategory_id,code,name,activity_code,activity_name,is_active,sort_order,created_at,updated_at)
VALUES

-- CA

('act_ca_practice','sub_prof_ca','CA','Chartered Accountancy Practice','CA','Chartered Accountancy Practice',1,10,datetime('now'),datetime('now')),
('act_audit','sub_prof_ca','AUDIT','Audit & Assurance','AUDIT','Audit & Assurance',1,20,datetime('now'),datetime('now')),
('act_taxation','sub_prof_ca','TAX','Taxation Services','TAX','Taxation Services',1,30,datetime('now'),datetime('now')),
('act_gst','sub_prof_ca','GST','GST Advisory','GST','GST Advisory',1,40,datetime('now'),datetime('now')),

-- LEGAL

('act_legal_practice','sub_prof_legal','LEGAL','Legal Practice','LEGAL','Legal Practice',1,10,datetime('now'),datetime('now')),
('act_litigation','sub_prof_legal','LIT','Litigation Services','LIT','Litigation Services',1,20,datetime('now'),datetime('now')),
('act_corporate_law','sub_prof_legal','CORPLAW','Corporate Law','CORPLAW','Corporate Law',1,30,datetime('now'),datetime('now')),

-- CONSULTING

('act_management_consulting','sub_prof_consulting','MGMT','Management Consulting','MGMT','Management Consulting',1,10,datetime('now'),datetime('now')),
('act_business_advisory','sub_prof_consulting','ADVISORY','Business Advisory','ADVISORY','Business Advisory',1,20,datetime('now'),datetime('now')),
('act_strategy','sub_prof_consulting','STRAT','Strategy Consulting','STRAT','Strategy Consulting',1,30,datetime('now'),datetime('now')),

-- ECOMMERCE

('act_marketplace','sub_retail_ecom','ECOM','E-Commerce Marketplace','ECOM','E-Commerce Marketplace',1,10,datetime('now'),datetime('now')),
('act_d2c','sub_retail_ecom','D2C','Direct To Consumer','D2C','Direct To Consumer',1,20,datetime('now'),datetime('now')),
('act_online_retail','sub_retail_ecom','ONLINE','Online Retail','ONLINE','Online Retail',1,30,datetime('now'),datetime('now')),

-- RETAIL STORES

('act_retail_store','sub_retail_store','STORE','Retail Store Operations','STORE','Retail Store Operations',1,10,datetime('now'),datetime('now')),
('act_supermarket','sub_retail_store','SUPER','Supermarket Operations','SUPER','Supermarket Operations',1,20,datetime('now'),datetime('now')),

-- DISTRIBUTION

('act_retail_distribution','sub_retail_distribution','RETDIST','Retail Distribution','RETDIST','Retail Distribution',1,10,datetime('now'),datetime('now')),
('act_warehousing','sub_retail_distribution','WARE','Warehousing','WARE','Warehousing',1,20,datetime('now'),datetime('now')),

-- IMPORT

('act_import_trade','sub_trade_import','IMPORT','Import Trade','IMPORT','Import Trade',1,10,datetime('now'),datetime('now')),
('act_import_distribution','sub_trade_import','IMPDIST','Import Distribution','IMPDIST','Import Distribution',1,20,datetime('now'),datetime('now')),

-- EXPORT

('act_export_trade','sub_trade_export','EXPORT','Export Trade','EXPORT','Export Trade',1,10,datetime('now'),datetime('now')),
('act_export_house','sub_trade_export','EXPHOUSE','Export House','EXPHOUSE','Export House',1,20,datetime('now'),datetime('now')),

-- WHOLESALE

('act_wholesale_trade','sub_trade_wholesale','WHOLE','Wholesale Trade','WHOLE','Wholesale Trade',1,10,datetime('now'),datetime('now')),
('act_b2b_distribution','sub_trade_wholesale','B2B','B2B Distribution','B2B','B2B Distribution',1,20,datetime('now'),datetime('now')),

-- ASSOCIATIONS

('act_chamber','sub_other_association','CHAMBER','Chamber of Commerce','CHAMBER','Chamber of Commerce',1,10,datetime('now'),datetime('now')),
('act_trade_association','sub_other_association','ASSOC','Trade Association','ASSOC','Trade Association',1,20,datetime('now'),datetime('now')),

-- NGO

('act_ngo_services','sub_other_ngo','NGO','NGO Activities','NGO','NGO Activities',1,10,datetime('now'),datetime('now')),
('act_social_welfare','sub_other_ngo','WELFARE','Social Welfare','WELFARE','Social Welfare',1,20,datetime('now'),datetime('now'));