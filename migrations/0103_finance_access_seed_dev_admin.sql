INSERT OR IGNORE INTO finance_roles (
  id,
  tenant_id,
  finance_tenant_id,
  role_code,
  role_name,
  description,
  is_system,
  status,
  created_at,
  created_by,
  updated_at,
  updated_by
)
SELECT
  'frole_finance_admin',
  'DEFAULT',
  id,
  'FINANCE_ADMIN',
  'Finance Administrator',
  'Full access to Finance module.',
  1,
  'ACTIVE',
  datetime('now'),
  'system',
  datetime('now'),
  'system'
FROM finance_tenants
WHERE tenant_code = 'DEFAULT';

INSERT OR IGNORE INTO finance_users (
  id,
  tenant_id,
  finance_tenant_id,
  platform_user_id,
  employee_id,
  finance_code,
  display_name,
  default_organization_id,
  default_cost_center_id,
  default_currency,
  default_location,
  finance_role_code,
  approval_level,
  posting_limit,
  status,
  created_at,
  created_by,
  updated_at,
  updated_by
)
SELECT
  'fu_rowepal_admin',
  'DEFAULT',
  ft.id,
  'usr_342c433a-3bfc-4ce2-bf18-a5332615353b',
  NULL,
  'FIN000001',
  'Rowe & Pal Finance Admin',
  fo.id,
  NULL,
  'INR',
  NULL,
  'FINANCE_ADMIN',
  999,
  NULL,
  'ACTIVE',
  datetime('now'),
  'system',
  datetime('now'),
  'system'
FROM finance_tenants ft
JOIN finance_organizations fo
  ON fo.finance_tenant_id = ft.id
WHERE ft.tenant_code = 'DEFAULT'
  AND fo.organization_name LIKE '%Rowe%Pal%'
LIMIT 1;

INSERT OR IGNORE INTO finance_user_organization_access (
  id,
  tenant_id,
  finance_tenant_id,
  finance_user_id,
  organization_id,
  access_level,
  status,
  created_at,
  created_by,
  updated_at,
  updated_by
)
SELECT
  'fuo_rowepal_admin',
  'DEFAULT',
  fu.finance_tenant_id,
  fu.id,
  fu.default_organization_id,
  'FULL',
  'ACTIVE',
  datetime('now'),
  'system',
  datetime('now'),
  'system'
FROM finance_users fu
WHERE fu.id = 'fu_rowepal_admin'
  AND fu.default_organization_id IS NOT NULL;

WITH permissions(permission_code) AS (
  VALUES
    ('finance.access'),
    ('finance.admin.view'),
    ('finance.admin.manage_users'),
    ('finance.admin.manage_roles'),
    ('finance.organization.view'),
    ('finance.organization.manage'),
    ('finance.coa.view'),
    ('finance.coa.create'),
    ('finance.coa.update'),
    ('finance.coa.delete'),
    ('finance.coa.import'),
    ('finance.coa.export'),
    ('finance.financial_year.view'),
    ('finance.financial_year.create'),
    ('finance.financial_year.update'),
    ('finance.financial_year.delete'),
    ('finance.financial_year.open'),
    ('finance.financial_year.close'),
    ('finance.period.view'),
    ('finance.period.open'),
    ('finance.period.close'),
    ('finance.period.lock'),
    ('finance.voucher.view'),
    ('finance.voucher.create'),
    ('finance.voucher.update'),
    ('finance.voucher.delete'),
    ('finance.voucher.post'),
    ('finance.voucher.approve'),
    ('finance.voucher.cancel'),
    ('finance.gl.view'),
    ('finance.reports.view')
)
INSERT OR IGNORE INTO finance_role_permissions (
  id,
  tenant_id,
  finance_tenant_id,
  role_code,
  permission_code,
  status,
  created_at,
  created_by,
  updated_at,
  updated_by
)
SELECT
  'frp_admin_' || replace(permission_code, '.', '_'),
  'DEFAULT',
  ft.id,
  'FINANCE_ADMIN',
  permission_code,
  'ACTIVE',
  datetime('now'),
  'system',
  datetime('now'),
  'system'
FROM finance_tenants ft
CROSS JOIN permissions
WHERE ft.tenant_code = 'DEFAULT';