import type {
  FinanceAccountType,
  FinanceNaturalBalance,
  FinanceRecordStatus,
} from "../types/chartOfAccounts.types";

export interface FinanceAccountEntity {
  id: string;
  financeTenantId: string;
  organizationId: string;
  groupId: string;
  parentAccountId: string | null;
  accountCode: string;
  accountName: string;
  shortName: string | null;
  accountType: FinanceAccountType;
  naturalBalance: FinanceNaturalBalance;
  postingAllowed: boolean;
  controlAccount: boolean;
  reconciliationRequired: boolean;
  cashAccount: boolean;
  bankAccount: boolean;
  openingBalance: number;
  openingBalanceType: FinanceNaturalBalance;
  isSystem: boolean;
  status: FinanceRecordStatus;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
  deletedAt: string | null;
  deletedBy: string | null;
  version: number;
}

export interface FinanceAccountRow {
  id: string;
  finance_tenant_id: string;
  organization_id: string;
  group_id: string;
  parent_account_id: string | null;
  account_code: string;
  account_name: string;
  short_name: string | null;
  account_type: FinanceAccountType;
  natural_balance: FinanceNaturalBalance;
  posting_allowed: number;
  control_account: number;
  reconciliation_required: number;
  cash_account: number;
  bank_account: number;
  opening_balance: number;
  opening_balance_type: FinanceNaturalBalance;
  is_system: number;
  status: FinanceRecordStatus;
  created_at: string;
  created_by: string | null;
  updated_at: string;
  updated_by: string | null;
  deleted_at: string | null;
  deleted_by: string | null;
  version: number;
}

export function mapFinanceAccountRow(row: FinanceAccountRow): FinanceAccountEntity {
  return {
    id: row.id,
    financeTenantId: row.finance_tenant_id,
    organizationId: row.organization_id,
    groupId: row.group_id,
    parentAccountId: row.parent_account_id,
    accountCode: row.account_code,
    accountName: row.account_name,
    shortName: row.short_name,
    accountType: row.account_type,
    naturalBalance: row.natural_balance,
    postingAllowed: row.posting_allowed === 1,
    controlAccount: row.control_account === 1,
    reconciliationRequired: row.reconciliation_required === 1,
    cashAccount: row.cash_account === 1,
    bankAccount: row.bank_account === 1,
    openingBalance: Number(row.opening_balance),
    openingBalanceType: row.opening_balance_type,
    isSystem: row.is_system === 1,
    status: row.status,
    createdAt: row.created_at,
    createdBy: row.created_by,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
    deletedAt: row.deleted_at,
    deletedBy: row.deleted_by,
    version: row.version,
  };
}