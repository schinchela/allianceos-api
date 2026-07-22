import type { D1Database } from "@cloudflare/workers-types";

import {
  mapBankAccountRow,
  type BankAccountEntity,
  type BankAccountRow,
  type BankAccountStatus,
  type BankAccountType,
  type CoreOwnerType,
} from "../entities/bankAccount.entity";

export interface CreateBankAccountRecord {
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
  createdBy: string | null;
}

export interface UpdateBankAccountRecord extends CreateBankAccountRecord {
  status: BankAccountStatus;
  updatedBy: string | null;
}

export class BankAccountRepository {
  constructor(private readonly db: D1Database) {}

  async list(tenantId: string, ownerType: CoreOwnerType, ownerId: string): Promise<BankAccountEntity[]> {
    const result = await this.db.prepare(`
      SELECT * FROM core_bank_accounts
      WHERE tenant_id = ? AND owner_type = ? AND owner_id = ?
      ORDER BY is_default DESC, bank_name
    `).bind(tenantId, ownerType, ownerId).all<BankAccountRow>();

    return (result.results ?? []).map(mapBankAccountRow);
  }

  async findById(tenantId: string, id: string): Promise<BankAccountEntity | null> {
    const row = await this.db.prepare(`
      SELECT * FROM core_bank_accounts
      WHERE tenant_id = ? AND id = ?
      LIMIT 1
    `).bind(tenantId, id).first<BankAccountRow>();

    return row ? mapBankAccountRow(row) : null;
  }

  async clearDefault(tenantId: string, ownerType: CoreOwnerType, ownerId: string): Promise<void> {
    await this.db.prepare(`
      UPDATE core_bank_accounts
      SET is_default = 0, updated_at = CURRENT_TIMESTAMP
      WHERE tenant_id = ? AND owner_type = ? AND owner_id = ?
    `).bind(tenantId, ownerType, ownerId).run();
  }

  async create(record: CreateBankAccountRecord): Promise<void> {
    await this.db.prepare(`
      INSERT INTO core_bank_accounts (
        id, tenant_id, owner_type, owner_id,
        account_holder_name, bank_name, branch_name,
        account_number, account_type, ifsc_code, swift_code, iban,
        currency_code, is_default, remarks, status,
        created_by, updated_by
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)
    `).bind(
      record.id,
      record.tenantId,
      record.ownerType,
      record.ownerId,
      record.accountHolderName,
      record.bankName,
      record.branchName,
      record.accountNumber,
      record.accountType,
      record.ifscCode,
      record.swiftCode,
      record.iban,
      record.currencyCode,
      record.isDefault ? 1 : 0,
      record.remarks,
      record.createdBy,
      record.createdBy,
    ).run();
  }

  async update(record: UpdateBankAccountRecord): Promise<void> {
    await this.db.prepare(`
      UPDATE core_bank_accounts
      SET
        account_holder_name = ?,
        bank_name = ?,
        branch_name = ?,
        account_number = ?,
        account_type = ?,
        ifsc_code = ?,
        swift_code = ?,
        iban = ?,
        currency_code = ?,
        is_default = ?,
        remarks = ?,
        status = ?,
        updated_at = CURRENT_TIMESTAMP,
        updated_by = ?
      WHERE tenant_id = ? AND id = ?
    `).bind(
      record.accountHolderName,
      record.bankName,
      record.branchName,
      record.accountNumber,
      record.accountType,
      record.ifscCode,
      record.swiftCode,
      record.iban,
      record.currencyCode,
      record.isDefault ? 1 : 0,
      record.remarks,
      record.status,
      record.updatedBy,
      record.tenantId,
      record.id,
    ).run();
  }

  async archive(tenantId: string, id: string, updatedBy: string | null): Promise<void> {
    await this.db.prepare(`
      UPDATE core_bank_accounts
      SET status = 'ARCHIVED',
          is_default = 0,
          updated_at = CURRENT_TIMESTAMP,
          updated_by = ?
      WHERE tenant_id = ? AND id = ?
    `).bind(updatedBy, tenantId, id).run();
  }
}