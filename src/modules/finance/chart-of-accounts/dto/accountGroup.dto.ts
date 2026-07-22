import type {
  FinanceAccountType,
  FinanceNaturalBalance,
  FinanceRecordStatus,
} from "../types/chartOfAccounts.types";

export interface CreateAccountGroupDto {
  parentGroupId?: string | null;

  groupCode: string;
  groupName: string;

  groupType: FinanceAccountType;
  naturalBalance: FinanceNaturalBalance;

  /**
   * Deprecated compatibility field.
   *
   * The Chart of Accounts service derives the canonical
   * hierarchy level from parentGroupId.
   */
  level?: number | null;

  displayOrder?: number | null;
  isSystem?: boolean;
}

export interface UpdateAccountGroupDto {
  parentGroupId?: string | null;

  groupCode?: string;
  groupName?: string;

  groupType?: FinanceAccountType;
  naturalBalance?: FinanceNaturalBalance;

  /**
   * Deprecated compatibility field.
   *
   * Client-supplied values are ignored. The service derives
   * and maintains hierarchy levels.
   */
  level?: number | null;

  displayOrder?: number | null;
  isSystem?: boolean;
  status?: FinanceRecordStatus;
}