CREATE TABLE IF NOT EXISTS platform_timezones (
    id TEXT PRIMARY KEY,

    timezone_id TEXT NOT NULL UNIQUE,
    timezone_name TEXT NOT NULL,

    utc_offset TEXT NOT NULL,

    country_code TEXT,

    observes_dst INTEGER NOT NULL DEFAULT 0,

    status TEXT NOT NULL DEFAULT 'ACTIVE',

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CHECK (status IN ('ACTIVE','INACTIVE'))
);

CREATE INDEX IF NOT EXISTS idx_platform_timezones_country
ON platform_timezones(country_code);

CREATE INDEX IF NOT EXISTS idx_platform_timezones_status
ON platform_timezones(status);

INSERT OR IGNORE INTO platform_timezones
(
    id,
    timezone_id,
    timezone_name,
    utc_offset,
    country_code,
    observes_dst,
    status
)
VALUES

('tz_india','Asia/Kolkata','India Standard Time','UTC+05:30','IN',0,'ACTIVE'),

('tz_dubai','Asia/Dubai','Gulf Standard Time','UTC+04:00','AE',0,'ACTIVE'),

('tz_london','Europe/London','Greenwich Mean Time','UTC+00:00','GB',1,'ACTIVE'),

('tz_newyork','America/New_York','Eastern Time','UTC-05:00','US',1,'ACTIVE'),

('tz_losangeles','America/Los_Angeles','Pacific Time','UTC-08:00','US',1,'ACTIVE'),

('tz_singapore','Asia/Singapore','Singapore Standard Time','UTC+08:00','SG',0,'ACTIVE'),

('tz_tokyo','Asia/Tokyo','Japan Standard Time','UTC+09:00','JP',0,'ACTIVE'),

('tz_sydney','Australia/Sydney','Australian Eastern Time','UTC+10:00','AU',1,'ACTIVE');