export type CoreOwnerType =
  | "ASSOCIATION"
  | "PARTY"
  | "COMPANY"
  | "BRANCH"
  | "EMPLOYEE"
  | "MEMBER"
  | "CUSTOMER"
  | "VENDOR"
  | "PROJECT"
  | "WAREHOUSE"
  | "ASSET";

export type BankAccountType =
  | "CURRENT"
  | "SAVINGS"
  | "CASH_CREDIT"
  | "OVERDRAFT"
  | "LOAN"
  | "OTHER";

export type BankAccountStatus =
  | "ACTIVE"
  | "INACTIVE"
  | "ARCHIVED";

export interface BankAccountEntity {
  id: string;
  tenantId: string;
  ownerType: CoreOwnerType;
  ownerId: string;
  accountHolderName: string;
  bankName: string;
  branchName: string | null;
  accountNumber: string;
  accountType: BankAccountType;
  ifscCode: string | null;
  swiftCode: string | null;
  iban: string | null;
  currencyCode: string;
  isDefault: boolean;
  remarks: string | null;
  status: BankAccountStatus;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
}

export interface BankAccountRow {
  id: string;
  tenant_id: string;
  owner_type: CoreOwnerType;
  owner_id: string;
  account_holder_name: string;
  bank_name: string;
  branch_name: string | null;
  account_number: string;
  account_type: BankAccountType;
  ifsc_code: string | null;
  swift_code: string | null;
  iban: string | null;
  currency_code: string;
  is_default: number;
  remarks: string | null;
  status: BankAccountStatus;
  created_at: string;
  created_by: string | null;
  updated_at: string;
  updated_by: string | null;
}

export function mapBankAccountRow(
  row: BankAccountRow,
): BankAccountEntity {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    ownerType: row.owner_type,
    ownerId: row.owner_id,
    accountHolderName: row.account_holder_name,
    bankName: row.bank_name,
    branchName: row.branch_name,
    accountNumber: row.account_number,
    accountType: row.account_type,
    ifscCode: row.ifsc_code,
    swiftCode: row.swift_code,
    iban: row.iban,
    currencyCode: row.currency_code,
    isDefault: row.is_default === 1,
    remarks: row.remarks,
    status: row.status,
    createdAt: row.created_at,
    createdBy: row.created_by,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
  };
}