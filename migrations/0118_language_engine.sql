CREATE TABLE IF NOT EXISTS platform_languages (
  id TEXT PRIMARY KEY,

  language_code TEXT NOT NULL UNIQUE,
  language_name TEXT NOT NULL,
  native_name TEXT,

  text_direction TEXT NOT NULL DEFAULT 'LTR',

  status TEXT NOT NULL DEFAULT 'ACTIVE',

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CHECK (text_direction IN ('LTR', 'RTL')),
  CHECK (status IN ('ACTIVE', 'INACTIVE'))
);

CREATE INDEX IF NOT EXISTS idx_platform_languages_status
ON platform_languages (status);

INSERT OR IGNORE INTO platform_languages (
  id,
  language_code,
  language_name,
  native_name,
  text_direction,
  status
)
VALUES
('lang_en', 'en', 'English', 'English', 'LTR', 'ACTIVE'),
('lang_hi', 'hi', 'Hindi', 'हिन्दी', 'LTR', 'ACTIVE'),
('lang_fr', 'fr', 'French', 'Français', 'LTR', 'ACTIVE'),
('lang_de', 'de', 'German', 'Deutsch', 'LTR', 'ACTIVE'),
('lang_ar', 'ar', 'Arabic', 'العربية', 'RTL', 'ACTIVE'),
('lang_ja', 'ja', 'Japanese', '日本語', 'LTR', 'ACTIVE');