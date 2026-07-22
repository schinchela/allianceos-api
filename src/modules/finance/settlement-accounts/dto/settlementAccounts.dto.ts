import type { SettlementAccountDirection, SettlementAccountStatus, SettlementAccountType } from "../types/settlementAccounts.types";

export interface CreateSettlementAccountDto {
  code: string;
  name: string;
  description: string | null;
  accountType: SettlementAccountType;
  postingAccountId: string;
  currencyCode: string;
  direction: SettlementAccountDirection;
  defaultForReceipts: boolean;
  defaultForPayments: boolean;
  reconciliationRequired: boolean;
  clearingRequired: boolean;
  bankName: string | null;
  bankAccountName: string | null;
  bankAccountNumberLast4: string | null;
  ifscCode: string | null;
  swiftCode: string | null;
  walletProvider: string | null;
  compatiblePaymentMethodIds: string[];
  metadata: Record<string, unknown> | null;
}

export interface UpdateSettlementAccountDto extends Partial<CreateSettlementAccountDto> {
  expectedVersion: number;
  status?: SettlementAccountStatus;
}
