export const FinanceEventTypes = {
  FinanceInitialized: "finance.initialized",

  TenantCreated: "finance.tenant.created",

  OrganizationCreated: "finance.organization.created",
  OrganizationUpdated: "finance.organization.updated",

  AccountGroupCreated: "finance.account-group.created",
  AccountGroupUpdated: "finance.account-group.updated",
  AccountGroupDeleted: "finance.account-group.deleted",

  AccountCreated: "finance.account.created",
  AccountUpdated: "finance.account.updated",
  AccountDeleted: "finance.account.deleted",

  VoucherCreated: "finance.voucher.created",
  VoucherPosted: "finance.voucher.posted",

  JournalCreated: "finance.journal.created",
  JournalPosted: "finance.journal.posted",
} as const;

export type FinanceEventType =
  (typeof FinanceEventTypes)[keyof typeof FinanceEventTypes];