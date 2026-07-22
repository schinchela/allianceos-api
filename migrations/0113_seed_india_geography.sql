INSERT OR IGNORE INTO geography_regions (
  id,
  country_code,
  region_type,
  region_code,
  region_name,
  parent_region_id,
  status
)
VALUES (
  'geo_in',
  'IN',
  'COUNTRY',
  'IN',
  'India',
  NULL,
  'ACTIVE'
);

INSERT OR IGNORE INTO geography_regions (
  id,
  country_code,
  region_type,
  region_code,
  region_name,
  parent_region_id,
  status
)
VALUES
('geo_in_ap', 'IN', 'STATE', 'AP', 'Andhra Pradesh', 'geo_in', 'ACTIVE'),
('geo_in_ar', 'IN', 'STATE', 'AR', 'Arunachal Pradesh', 'geo_in', 'ACTIVE'),
('geo_in_as', 'IN', 'STATE', 'AS', 'Assam', 'geo_in', 'ACTIVE'),
('geo_in_br', 'IN', 'STATE', 'BR', 'Bihar', 'geo_in', 'ACTIVE'),
('geo_in_cg', 'IN', 'STATE', 'CG', 'Chhattisgarh', 'geo_in', 'ACTIVE'),
('geo_in_ga', 'IN', 'STATE', 'GA', 'Goa', 'geo_in', 'ACTIVE'),
('geo_in_gj', 'IN', 'STATE', 'GJ', 'Gujarat', 'geo_in', 'ACTIVE'),
('geo_in_hr', 'IN', 'STATE', 'HR', 'Haryana', 'geo_in', 'ACTIVE'),
('geo_in_hp', 'IN', 'STATE', 'HP', 'Himachal Pradesh', 'geo_in', 'ACTIVE'),
('geo_in_jh', 'IN', 'STATE', 'JH', 'Jharkhand', 'geo_in', 'ACTIVE'),
('geo_in_ka', 'IN', 'STATE', 'KA', 'Karnataka', 'geo_in', 'ACTIVE'),
('geo_in_kl', 'IN', 'STATE', 'KL', 'Kerala', 'geo_in', 'ACTIVE'),
('geo_in_mp', 'IN', 'STATE', 'MP', 'Madhya Pradesh', 'geo_in', 'ACTIVE'),
('geo_in_mh', 'IN', 'STATE', 'MH', 'Maharashtra', 'geo_in', 'ACTIVE'),
('geo_in_mn', 'IN', 'STATE', 'MN', 'Manipur', 'geo_in', 'ACTIVE'),
('geo_in_ml', 'IN', 'STATE', 'ML', 'Meghalaya', 'geo_in', 'ACTIVE'),
('geo_in_mz', 'IN', 'STATE', 'MZ', 'Mizoram', 'geo_in', 'ACTIVE'),
('geo_in_nl', 'IN', 'STATE', 'NL', 'Nagaland', 'geo_in', 'ACTIVE'),
('geo_in_od', 'IN', 'STATE', 'OD', 'Odisha', 'geo_in', 'ACTIVE'),
('geo_in_pb', 'IN', 'STATE', 'PB', 'Punjab', 'geo_in', 'ACTIVE'),
('geo_in_rj', 'IN', 'STATE', 'RJ', 'Rajasthan', 'geo_in', 'ACTIVE'),
('geo_in_sk', 'IN', 'STATE', 'SK', 'Sikkim', 'geo_in', 'ACTIVE'),
('geo_in_tn', 'IN', 'STATE', 'TN', 'Tamil Nadu', 'geo_in', 'ACTIVE'),
('geo_in_ts', 'IN', 'STATE', 'TS', 'Telangana', 'geo_in', 'ACTIVE'),
('geo_in_tr', 'IN', 'STATE', 'TR', 'Tripura', 'geo_in', 'ACTIVE'),
('geo_in_up', 'IN', 'STATE', 'UP', 'Uttar Pradesh', 'geo_in', 'ACTIVE'),
('geo_in_uk', 'IN', 'STATE', 'UK', 'Uttarakhand', 'geo_in', 'ACTIVE'),
('geo_in_wb', 'IN', 'STATE', 'WB', 'West Bengal', 'geo_in', 'ACTIVE'),

('geo_in_an', 'IN', 'STATE', 'AN', 'Andaman and Nicobar Islands', 'geo_in', 'ACTIVE'),
('geo_in_ch', 'IN', 'STATE', 'CH', 'Chandigarh', 'geo_in', 'ACTIVE'),
('geo_in_dh', 'IN', 'STATE', 'DH', 'Dadra and Nagar Haveli and Daman and Diu', 'geo_in', 'ACTIVE'),
('geo_in_dl', 'IN', 'STATE', 'DL', 'Delhi', 'geo_in', 'ACTIVE'),
('geo_in_jk', 'IN', 'STATE', 'JK', 'Jammu and Kashmir', 'geo_in', 'ACTIVE'),
('geo_in_la', 'IN', 'STATE', 'LA', 'Ladakh', 'geo_in', 'ACTIVE'),
('geo_in_ld', 'IN', 'STATE', 'LD', 'Lakshadweep', 'geo_in', 'ACTIVE'),
('geo_in_py', 'IN', 'STATE', 'PY', 'Puducherry', 'geo_in', 'ACTIVE');