-- =========================================================
-- 0092_subscription_center.sql
-- AllianceOS Subscription Center
-- Safe additive migration only.
-- =========================================================

CREATE TABLE IF NOT EXISTS subscription_plans (
  id TEXT PRIMARY KEY,
  plan_key TEXT NOT NULL UNIQUE,
  plan_name TEXT NOT NULL,
  description TEXT,
  billing_cycle TEXT NOT NULL DEFAULT 'MONTHLY',
  base_price REAL NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'INR',
  max_users INTEGER,
  max_storage_mb INTEGER,
  max_associations INTEGER,
  is_trial_available INTEGER NOT NULL DEFAULT 1,
  trial_days INTEGER NOT NULL DEFAULT 14,
  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS subscription_plan_modules (
  id TEXT PRIMARY KEY,
  plan_id TEXT NOT NULL,
  module_key TEXT NOT NULL,
  is_included INTEGER NOT NULL DEFAULT 1,
  usage_limit INTEGER,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (plan_id, module_key)
);

CREATE INDEX IF NOT EXISTS idx_subscription_plan_modules_plan
ON subscription_plan_modules (plan_id);

CREATE INDEX IF NOT EXISTS idx_subscription_plan_modules_module
ON subscription_plan_modules (module_key);

CREATE TABLE IF NOT EXISTS association_subscriptions (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,
  plan_id TEXT,
  plan_key TEXT,
  status TEXT NOT NULL DEFAULT 'TRIAL',
  billing_cycle TEXT NOT NULL DEFAULT 'MONTHLY',
  currency TEXT NOT NULL DEFAULT 'INR',
  amount REAL NOT NULL DEFAULT 0,
  trial_start_date TEXT,
  trial_end_date TEXT,
  current_period_start TEXT,
  current_period_end TEXT,
  renewal_date TEXT,
  cancelled_at TEXT,
  cancellation_reason TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (association_id)
);

CREATE INDEX IF NOT EXISTS idx_association_subscriptions_assoc
ON association_subscriptions (association_id);

CREATE INDEX IF NOT EXISTS idx_association_subscriptions_status
ON association_subscriptions (status);

CREATE INDEX IF NOT EXISTS idx_association_subscriptions_plan
ON association_subscriptions (plan_key);

CREATE TABLE IF NOT EXISTS subscription_invoices (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,
  subscription_id TEXT,
  invoice_number TEXT NOT NULL UNIQUE,
  invoice_date TEXT NOT NULL,
  due_date TEXT,
  status TEXT NOT NULL DEFAULT 'DRAFT',
  currency TEXT NOT NULL DEFAULT 'INR',
  subtotal REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  total_amount REAL NOT NULL DEFAULT 0,
  paid_amount REAL NOT NULL DEFAULT 0,
  balance_amount REAL NOT NULL DEFAULT 0,
  payment_reference TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_subscription_invoices_assoc
ON subscription_invoices (association_id);

CREATE INDEX IF NOT EXISTS idx_subscription_invoices_status
ON subscription_invoices (status);

CREATE TABLE IF NOT EXISTS subscription_usage_snapshots (
  id TEXT PRIMARY KEY,
  association_id TEXT NOT NULL,
  subscription_id TEXT,
  users_count INTEGER NOT NULL DEFAULT 0,
  storage_mb REAL NOT NULL DEFAULT 0,
  enabled_modules_count INTEGER NOT NULL DEFAULT 0,
  members_count INTEGER NOT NULL DEFAULT 0,
  employees_count INTEGER NOT NULL DEFAULT 0,
  captured_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_subscription_usage_snapshots_assoc
ON subscription_usage_snapshots (association_id);

CREATE INDEX IF NOT EXISTS idx_subscription_usage_snapshots_captured
ON subscription_usage_snapshots (captured_at);

INSERT OR IGNORE INTO subscription_plans (
  id,
  plan_key,
  plan_name,
  description,
  billing_cycle,
  base_price,
  currency,
  max_users,
  max_storage_mb,
  max_associations,
  is_trial_available,
  trial_days,
  is_active,
  sort_order
)
VALUES
  (
    'plan_starter',
    'STARTER',
    'Starter',
    'Entry-level package for small associations.',
    'MONTHLY',
    0,
    'INR',
    10,
    1024,
    1,
    1,
    14,
    1,
    10
  ),
  (
    'plan_growth',
    'GROWTH',
    'Growth',
    'Growing association package with broader module access.',
    'MONTHLY',
    0,
    'INR',
    50,
    5120,
    1,
    1,
    14,
    1,
    20
  ),
  (
    'plan_enterprise',
    'ENTERPRISE',
    'Enterprise',
    'Full enterprise package with custom limits and governance.',
    'MONTHLY',
    0,
    'INR',
    NULL,
    NULL,
    1,
    1,
    14,
    1,
    30
  );

INSERT OR IGNORE INTO permissions (
  id,
  permission_key,
  permission_name,
  module_key,
  created_at
)
VALUES
  (
    'perm_subscription_view',
    'subscription.view',
    'View Subscription Center',
    'core',
    CURRENT_TIMESTAMP
  ),
  (
    'perm_subscription_manage',
    'subscription.manage',
    'Manage Subscriptions',
    'core',
    CURRENT_TIMESTAMP
  );

INSERT OR IGNORE INTO role_permissions (
  id,
  role_id,
  permission_key,
  created_at
)
VALUES
  (
    'rp_super_subscription_view',
    'role_super_admin',
    'subscription.view',
    CURRENT_TIMESTAMP
  ),
  (
    'rp_super_subscription_manage',
    'role_super_admin',
    'subscription.manage',
    CURRENT_TIMESTAMP
  );