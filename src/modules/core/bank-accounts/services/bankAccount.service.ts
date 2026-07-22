import { randomUUID } from "node:crypto";

import type {
  BankAccountEntity,
  BankAccountStatus,
  BankAccountType,
  CoreOwnerType,
} from "../entities/bankAccount.entity";

import {
  BankAccountRepository,
  type CreateBankAccountRecord,
  type UpdateBankAccountRecord,
} from "../repository/bankAccount.repository";

export interface CreateBankAccountInput {
  tenantId: string;
  ownerType: CoreOwnerType;
  ownerId: string;
  accountHolderName: string;
  bankName: string;
  branchName?: string | null;
  accountNumber: string;
  accountType?: BankAccountType;
  ifscCode?: string | null;
  swiftCode?: string | null;
  iban?: string | null;
  currencyCode?: string;
  isDefault?: boolean;
  remarks?: string | null;
  createdBy?: string | null;
}

export interface UpdateBankAccountInput extends CreateBankAccountInput {
  id: string;
  status?: BankAccountStatus;
  updatedBy?: string | null;
}

export class BankAccountService {
  constructor(private readonly repository: BankAccountRepository) {}

  async list(tenantId: string, ownerType: CoreOwnerType, ownerId: string): Promise<BankAccountEntity[]> {
    return this.repository.list(tenantId, ownerType, ownerId);
  }

  async getById(tenantId: string, id: string): Promise<BankAccountEntity> {
    const bankAccount = await this.repository.findById(tenantId, id);

    if (!bankAccount) {
      throw new Error("Bank account not found.");
    }

    return bankAccount;
  }

  async create(input: CreateBankAccountInput): Promise<BankAccountEntity> {
    if (input.isDefault) {
      await this.repository.clearDefault(input.tenantId, input.ownerType, input.ownerId);
    }

    const record: CreateBankAccountRecord = {
      id: randomUUID(),
      tenantId: input.tenantId,
      ownerType: input.ownerType,
      ownerId: input.ownerId,
      accountHolderName: input.accountHolderName,
      bankName: input.bankName,
      branchName: input.branchName ?? null,
      accountNumber: input.accountNumber,
      accountType: input.accountType ?? "CURRENT",
      ifscCode: input.ifscCode ?? null,
      swiftCode: input.swiftCode ?? null,
      iban: input.iban ?? null,
      currencyCode: input.currencyCode ?? "INR",
      isDefault: input.isDefault ?? false,
      remarks: input.remarks ?? null,
      createdBy: input.createdBy ?? null,
    };

    await this.repository.create(record);
    return this.getById(input.tenantId, record.id);
  }

  async update(input: UpdateBankAccountInput): Promise<BankAccountEntity> {
    const existing = await this.getById(input.tenantId, input.id);

    if (input.isDefault) {
      await this.repository.clearDefault(input.tenantId, existing.ownerType, existing.ownerId);
    }

    const record: UpdateBankAccountRecord = {
      id: input.id,
      tenantId: input.tenantId,
      ownerType: existing.ownerType,
      ownerId: existing.ownerId,
      accountHolderName: input.accountHolderName,
      bankName: input.bankName,
      branchName: input.branchName ?? null,
      accountNumber: input.accountNumber,
      accountType: input.accountType ?? "CURRENT",
      ifscCode: input.ifscCode ?? null,
      swiftCode: input.swiftCode ?? null,
      iban: input.iban ?? null,
      currencyCode: input.currencyCode ?? "INR",
      isDefault: input.isDefault ?? false,
      remarks: input.remarks ?? null,
      createdBy: existing.createdBy,
      status: input.status ?? "ACTIVE",
      updatedBy: input.updatedBy ?? null,
    };

    await this.repository.update(record);
    return this.getById(input.tenantId, input.id);
  }

  async archive(tenantId: string, id: string, updatedBy: string | null): Promise<void> {
    await this.repository.archive(tenantId, id, updatedBy);
  }
}