import type {
  FinanceAccountType,
  FinanceNaturalBalance,
  FinanceRecordStatus,
} from "../types/chartOfAccounts.types";

export interface CreateAccountDto {
  groupId: string;
  parentAccountId?: string | null;

  accountCode: string;
  accountName: string;
  shortName?: string | null;

  accountType: FinanceAccountType;
  naturalBalance: FinanceNaturalBalance;

  postingAllowed?: boolean;
  controlAccount?: boolean;
  reconciliationRequired?: boolean;

  cashAccount?: boolean;
  bankAccount?: boolean;

  isSystem?: boolean;
}

export interface UpdateAccountDto {
  groupId?: string;
  parentAccountId?: string | null;

  accountCode?: string;
  accountName?: string;
  shortName?: string | null;

  accountType?: FinanceAccountType;
  naturalBalance?: FinanceNaturalBalance;

  postingAllowed?: boolean;
  controlAccount?: boolean;
  reconciliationRequired?: boolean;

  cashAccount?: boolean;
  bankAccount?: boolean;

  isSystem?: boolean;
  status?: FinanceRecordStatus;
}