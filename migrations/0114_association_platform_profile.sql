ALTER TABLE associations ADD COLUMN country_code TEXT NOT NULL DEFAULT 'IN';
ALTER TABLE associations ADD COLUMN locale TEXT NOT NULL DEFAULT 'en-IN';
ALTER TABLE associations ADD COLUMN date_format TEXT NOT NULL DEFAULT 'DD/MM/YYYY';
ALTER TABLE associations ADD COLUMN number_format TEXT NOT NULL DEFAULT 'INDIAN';
ALTER TABLE associations ADD COLUMN financial_year_start_month INTEGER NOT NULL DEFAULT 4;
ALTER TABLE associations ADD COLUMN financial_year_start_day INTEGER NOT NULL DEFAULT 1;
ALTER TABLE associations ADD COLUMN currency_symbol TEXT NOT NULL DEFAULT '₹';