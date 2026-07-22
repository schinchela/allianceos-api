CREATE TABLE IF NOT EXISTS platform_currencies (
  id TEXT PRIMARY KEY,

  currency_code TEXT NOT NULL UNIQUE,
  currency_name TEXT NOT NULL,
  currency_symbol TEXT NOT NULL,

  iso_numeric_code TEXT,
  decimal_places INTEGER NOT NULL DEFAULT 2,
  minor_unit_name TEXT,

  country_code TEXT,
  status TEXT NOT NULL DEFAULT 'ACTIVE',

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CHECK (status IN ('ACTIVE', 'INACTIVE'))
);

CREATE INDEX IF NOT EXISTS idx_platform_currencies_status
ON platform_currencies (status);

CREATE INDEX IF NOT EXISTS idx_platform_currencies_country
ON platform_currencies (country_code);

INSERT OR IGNORE INTO platform_currencies (
  id,
  currency_code,
  currency_name,
  currency_symbol,
  iso_numeric_code,
  decimal_places,
  minor_unit_name,
  country_code,
  status
)
VALUES
('cur_inr', 'INR', 'Indian Rupee', '₹', '356', 2, 'Paisa', 'IN', 'ACTIVE'),
('cur_usd', 'USD', 'US Dollar', '$', '840', 2, 'Cent', 'US', 'ACTIVE'),
('cur_eur', 'EUR', 'Euro', '€', '978', 2, 'Cent', 'EU', 'ACTIVE'),
('cur_gbp', 'GBP', 'Pound Sterling', '£', '826', 2, 'Penny', 'GB', 'ACTIVE'),
('cur_aed', 'AED', 'UAE Dirham', 'د.إ', '784', 2, 'Fils', 'AE', 'ACTIVE'),
('cur_sgd', 'SGD', 'Singapore Dollar', '$', '702', 2, 'Cent', 'SG', 'ACTIVE'),
('cur_jpy', 'JPY', 'Japanese Yen', '¥', '392', 0, NULL, 'JP', 'ACTIVE'),
('cur_aud', 'AUD', 'Australian Dollar', '$', '036', 2, 'Cent', 'AU', 'ACTIVE'),
('cur_cad', 'CAD', 'Canadian Dollar', '$', '124', 2, 'Cent', 'CA', 'ACTIVE');