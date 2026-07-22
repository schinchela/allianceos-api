export const FinanceRoles = {
  FINANCE_ADMIN: "FINANCE_ADMIN",
  FINANCE_MANAGER: "FINANCE_MANAGER",
  ACCOUNTANT: "ACCOUNTANT",
  APPROVER: "APPROVER",
  AUDITOR: "AUDITOR",
  VIEWER: "VIEWER",
} as const;

export const FinancePermissions = {
  FINANCE_ACCESS: "finance.access",

  ADMIN_VIEW: "finance.admin.view",
  ADMIN_MANAGE_USERS: "finance.admin.manage_users",
  ADMIN_MANAGE_ROLES: "finance.admin.manage_roles",

  ORGANIZATION_VIEW: "finance.organization.view",
  ORGANIZATION_MANAGE: "finance.organization.manage",

  COA_VIEW: "finance.coa.view",
  COA_CREATE: "finance.coa.create",
  COA_UPDATE: "finance.coa.update",
  COA_DELETE: "finance.coa.delete",
  COA_IMPORT: "finance.coa.import",
  COA_EXPORT: "finance.coa.export",

  FINANCIAL_YEAR_VIEW: "finance.financial_year.view",
  FINANCIAL_YEAR_CREATE: "finance.financial_year.create",
  FINANCIAL_YEAR_UPDATE: "finance.financial_year.update",
  FINANCIAL_YEAR_DELETE: "finance.financial_year.delete",
  FINANCIAL_YEAR_OPEN: "finance.financial_year.open",
  FINANCIAL_YEAR_CLOSE: "finance.financial_year.close",

  PERIOD_VIEW: "finance.period.view",
  PERIOD_OPEN: "finance.period.open",
  PERIOD_CLOSE: "finance.period.close",
  PERIOD_LOCK: "finance.period.lock",

  VOUCHER_VIEW: "finance.voucher.view",
  VOUCHER_CREATE: "finance.voucher.create",
  VOUCHER_UPDATE: "finance.voucher.update",
  VOUCHER_DELETE: "finance.voucher.delete",
  VOUCHER_POST: "finance.voucher.post",
  VOUCHER_APPROVE: "finance.voucher.approve",
  VOUCHER_CANCEL: "finance.voucher.cancel",

  GL_VIEW: "finance.gl.view",
  REPORTS_VIEW: "finance.reports.view",
} as const;

export const FinanceAdminPermissions = Object.values(FinancePermissions);