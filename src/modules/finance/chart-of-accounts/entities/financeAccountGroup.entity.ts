import type {
  FinanceAccountType,
  FinanceNaturalBalance,
  FinanceRecordStatus,
} from "../types/chartOfAccounts.types";

export interface FinanceAccountGroupEntity {
  id: string;
  financeTenantId: string;
  organizationId: string;
  parentGroupId: string | null;
  groupCode: string;
  groupName: string;
  groupType: FinanceAccountType;
  naturalBalance: FinanceNaturalBalance;
  level: number;
  displayOrder: number;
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

export interface FinanceAccountGroupRow {
  id: string;
  finance_tenant_id: string;
  organization_id: string;
  parent_group_id: string | null;
  group_code: string;
  group_name: string;
  group_type: FinanceAccountType;
  natural_balance: FinanceNaturalBalance;
  level: number;
  display_order: number;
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

export function mapFinanceAccountGroupRow(
  row: FinanceAccountGroupRow,
): FinanceAccountGroupEntity {
  return {
    id: row.id,
    financeTenantId: row.finance_tenant_id,
    organizationId: row.organization_id,
    parentGroupId: row.parent_group_id,
    groupCode: row.group_code,
    groupName: row.group_name,
    groupType: row.group_type,
    naturalBalance: row.natural_balance,
    level: row.level,
    displayOrder: row.display_order,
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