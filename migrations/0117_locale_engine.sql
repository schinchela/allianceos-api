CREATE TABLE IF NOT EXISTS platform_locales (
  id TEXT PRIMARY KEY,

  locale_code TEXT NOT NULL UNIQUE,
  locale_name TEXT NOT NULL,

  language_code TEXT NOT NULL,
  language_name TEXT NOT NULL,

  country_code TEXT,

  status TEXT NOT NULL DEFAULT 'ACTIVE',

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CHECK (status IN ('ACTIVE', 'INACTIVE'))
);

CREATE INDEX IF NOT EXISTS idx_platform_locales_country
ON platform_locales (country_code);

CREATE INDEX IF NOT EXISTS idx_platform_locales_language
ON platform_locales (language_code);

CREATE INDEX IF NOT EXISTS idx_platform_locales_status
ON platform_locales (status);

INSERT OR IGNORE INTO platform_locales (
  id,
  locale_code,
  locale_name,
  language_code,
  language_name,
  country_code,
  status
)
VALUES
('loc_en_in', 'en-IN', 'English (India)', 'en', 'English', 'IN', 'ACTIVE'),
('loc_hi_in', 'hi-IN', 'Hindi (India)', 'hi', 'Hindi', 'IN', 'ACTIVE'),
('loc_en_us', 'en-US', 'English (United States)', 'en', 'English', 'US', 'ACTIVE'),
('loc_en_gb', 'en-GB', 'English (United Kingdom)', 'en', 'English', 'GB', 'ACTIVE'),
('loc_en_ae', 'en-AE', 'English (United Arab Emirates)', 'en', 'English', 'AE', 'ACTIVE'),
('loc_ar_ae', 'ar-AE', 'Arabic (United Arab Emirates)', 'ar', 'Arabic', 'AE', 'ACTIVE'),
('loc_en_sg', 'en-SG', 'English (Singapore)', 'en', 'English', 'SG', 'ACTIVE'),
('loc_ja_jp', 'ja-JP', 'Japanese (Japan)', 'ja', 'Japanese', 'JP', 'ACTIVE'),
('loc_en_au', 'en-AU', 'English (Australia)', 'en', 'English', 'AU', 'ACTIVE'),
('loc_en_ca', 'en-CA', 'English (Canada)', 'en', 'English', 'CA', 'ACTIVE'),
('loc_fr_ca', 'fr-CA', 'French (Canada)', 'fr', 'French', 'CA', 'ACTIVE');