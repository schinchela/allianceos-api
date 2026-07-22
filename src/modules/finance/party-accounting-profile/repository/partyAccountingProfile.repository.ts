import { BaseFinanceRepository } from "../../shared/base/BaseFinanceRepository";
import {
  mapPartyAccountingProfileRow,
  type PartyAccountingProfileEntity,
  type PartyAccountingProfileRow,
} from "../entities/partyAccountingProfile.entity";
import type {
  FinanceD1Database,
  PartyAccountingProfileStatus,
  PartySettlementPreference,
} from "../types/partyAccountingProfile.types";

export class PartyAccountingProfileRepository extends BaseFinanceRepository {
  constructor(db: FinanceD1Database) {
    super(db);
  }

  async resolvePublicContext(tenantCode: string, organizationId: string) {
    return this.resolveContext(tenantCode, organizationId);
  }

  async findParty(tenantCode: string, partyId: string): Promise<{ id: string; status: string } | null> {
    return this.first<{ id: string; status: string }>(
      `SELECT id, status FROM parties WHERE tenant_id = ? AND id = ? LIMIT 1`,
      [tenantCode, partyId],
    );
  }

  async findAccount(
    financeTenantId: string,
    organizationId: string,
    accountId: string,
  ): Promise<{ id: string; status: string; accountType: string; postingAllowed: number } | null> {
    const row = await this.first<{
      id: string;
      status: string;
      account_type: string;
      posting_allowed: number;
    }>(
      `SELECT id, status, account_type, posting_allowed
       FROM finance_accounts
       WHERE finance_tenant_id = ?
         AND organization_id = ?
         AND id = ?
         AND deleted_at IS NULL`,
      [financeTenantId, organizationId, accountId],
    );
    return row
      ? {
          id: row.id,
          status: row.status,
          accountType: row.account_type,
          postingAllowed: row.posting_allowed,
        }
      : null;
  }

  async findCurrency(
    financeTenantId: string,
    organizationId: string,
    code: string,
  ): Promise<{ id: string; code: string; status: string; allowTransactions: number } | null> {
    const row = await this.first<{
      id: string;
      code: string;
      status: string;
      allow_transactions: number;
    }>(
      `SELECT id, code, status, allow_transactions
       FROM finance_currencies
       WHERE finance_tenant_id = ?
         AND organization_id = ?
         AND code = ?
         AND deleted_at IS NULL`,
      [financeTenantId, organizationId, code],
    );

    return row
      ? {
          id: row.id,
          code: row.code,
          status: row.status,
          allowTransactions: row.allow_transactions,
        }
      : null;
  }

  async findById(
    financeTenantId: string,
    organizationId: string,
    profileId: string,
  ): Promise<PartyAccountingProfileEntity | null> {
    const row = await this.first<PartyAccountingProfileRow>(
      `SELECT * FROM finance_party_accounting_profiles
       WHERE finance_tenant_id = ? AND organization_id = ? AND id = ? AND deleted_at IS NULL`,
      [financeTenantId, organizationId, profileId],
    );
    return row ? mapPartyAccountingProfileRow(row) : null;
  }

  async findByPartyId(
    financeTenantId: string,
    organizationId: string,
    partyId: string,
  ): Promise<PartyAccountingProfileEntity | null> {
    const row = await this.first<PartyAccountingProfileRow>(
      `SELECT * FROM finance_party_accounting_profiles
       WHERE finance_tenant_id = ? AND organization_id = ? AND party_id = ? AND deleted_at IS NULL`,
      [financeTenantId, organizationId, partyId],
    );
    return row ? mapPartyAccountingProfileRow(row) : null;
  }

  async list(
    financeTenantId: string,
    organizationId: string,
    status?: PartyAccountingProfileStatus,
  ): Promise<PartyAccountingProfileEntity[]> {
    const where = status ? " AND status = ?" : "";
    const bindings: Array<string | number | null> = [financeTenantId, organizationId];
    if (status) bindings.push(status);
    const rows = await this.all<PartyAccountingProfileRow>(
      `SELECT * FROM finance_party_accounting_profiles
       WHERE finance_tenant_id = ? AND organization_id = ? AND deleted_at IS NULL${where}
       ORDER BY updated_at DESC, id ASC`,
      bindings,
    );
    return rows.map(mapPartyAccountingProfileRow);
  }

  async create(record: {
    id: string;
    financeTenantId: string;
    organizationId: string;
    partyId: string;
    receivableControlAccountId: string | null;
    payableControlAccountId: string | null;
    advanceReceivedAccountId: string | null;
    advancePaidAccountId: string | null;
    depositAccountId: string | null;
    retentionReceivableAccountId: string | null;
    retentionPayableAccountId: string | null;
    defaultCurrency: string;
    paymentTermsCode: string | null;
    creditLimit: number;
    creditDays: number;
    settlementPreference: PartySettlementPreference;
    withholdingApplicable: boolean;
    taxApplicable: boolean;
    complianceMetadata: Record<string, unknown> | null;
    userId: string | null;
    now: string;
  }): Promise<PartyAccountingProfileEntity> {
    await this.run(
      `INSERT INTO finance_party_accounting_profiles (
        id, finance_tenant_id, organization_id, party_id,
        receivable_control_account_id, payable_control_account_id,
        advance_received_account_id, advance_paid_account_id, deposit_account_id,
        retention_receivable_account_id, retention_payable_account_id,
        default_currency, payment_terms_code, credit_limit, credit_days,
        settlement_preference, withholding_applicable, tax_applicable,
        compliance_metadata_json, status,
        created_at, created_by, updated_at, updated_by, version
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?, ?, ?, 1)`,
      [
        record.id, record.financeTenantId, record.organizationId, record.partyId,
        record.receivableControlAccountId, record.payableControlAccountId,
        record.advanceReceivedAccountId, record.advancePaidAccountId, record.depositAccountId,
        record.retentionReceivableAccountId, record.retentionPayableAccountId,
        record.defaultCurrency, record.paymentTermsCode, record.creditLimit, record.creditDays,
        record.settlementPreference, record.withholdingApplicable ? 1 : 0,
        record.taxApplicable ? 1 : 0,
        record.complianceMetadata ? JSON.stringify(record.complianceMetadata) : null,
        record.now, record.userId, record.now, record.userId,
      ],
    );
    return this.ensureFound(
      await this.findById(record.financeTenantId, record.organizationId, record.id),
      "Unable to read created Party Accounting Profile.",
    );
  }

  async update(record: {
    id: string;
    financeTenantId: string;
    organizationId: string;
    expectedVersion: number;
    values: Partial<{
      receivableControlAccountId: string | null;
      payableControlAccountId: string | null;
      advanceReceivedAccountId: string | null;
      advancePaidAccountId: string | null;
      depositAccountId: string | null;
      retentionReceivableAccountId: string | null;
      retentionPayableAccountId: string | null;
      defaultCurrency: string;
      paymentTermsCode: string | null;
      creditLimit: number;
      creditDays: number;
      settlementPreference: PartySettlementPreference;
      withholdingApplicable: boolean;
      taxApplicable: boolean;
      complianceMetadata: Record<string, unknown> | null;
      status: PartyAccountingProfileStatus;
    }>;
    userId: string | null;
    now: string;
  }): Promise<PartyAccountingProfileEntity | null> {
    const columns: string[] = [];
    const bindings: Array<string | number | null> = [];
    const add = (column: string, value: string | number | null) => {
      columns.push(`${column} = ?`);
      bindings.push(value);
    };
    const v = record.values;
    if (v.receivableControlAccountId !== undefined) add("receivable_control_account_id", v.receivableControlAccountId);
    if (v.payableControlAccountId !== undefined) add("payable_control_account_id", v.payableControlAccountId);
    if (v.advanceReceivedAccountId !== undefined) add("advance_received_account_id", v.advanceReceivedAccountId);
    if (v.advancePaidAccountId !== undefined) add("advance_paid_account_id", v.advancePaidAccountId);
    if (v.depositAccountId !== undefined) add("deposit_account_id", v.depositAccountId);
    if (v.retentionReceivableAccountId !== undefined) add("retention_receivable_account_id", v.retentionReceivableAccountId);
    if (v.retentionPayableAccountId !== undefined) add("retention_payable_account_id", v.retentionPayableAccountId);
    if (v.defaultCurrency !== undefined) add("default_currency", v.defaultCurrency);
    if (v.paymentTermsCode !== undefined) add("payment_terms_code", v.paymentTermsCode);
    if (v.creditLimit !== undefined) add("credit_limit", v.creditLimit);
    if (v.creditDays !== undefined) add("credit_days", v.creditDays);
    if (v.settlementPreference !== undefined) add("settlement_preference", v.settlementPreference);
    if (v.withholdingApplicable !== undefined) add("withholding_applicable", v.withholdingApplicable ? 1 : 0);
    if (v.taxApplicable !== undefined) add("tax_applicable", v.taxApplicable ? 1 : 0);
    if (v.complianceMetadata !== undefined) add("compliance_metadata_json", v.complianceMetadata ? JSON.stringify(v.complianceMetadata) : null);
    if (v.status !== undefined) add("status", v.status);
    if (columns.length === 0) return this.findById(record.financeTenantId, record.organizationId, record.id);
    columns.push("updated_at = ?", "updated_by = ?", "version = version + 1");
    bindings.push(record.now, record.userId, record.financeTenantId, record.organizationId, record.id, record.expectedVersion);
    const result = await this.run(
      `UPDATE finance_party_accounting_profiles SET ${columns.join(", ")}
       WHERE finance_tenant_id = ? AND organization_id = ? AND id = ?
         AND version = ? AND deleted_at IS NULL`,
      bindings,
    );
    if ((result.meta?.changes ?? 0) === 0) return null;
    return this.findById(record.financeTenantId, record.organizationId, record.id);
  }

  async archive(record: {
    id: string;
    financeTenantId: string;
    organizationId: string;
    expectedVersion: number;
    userId: string | null;
    now: string;
  }): Promise<boolean> {
    const result = await this.run(
      `UPDATE finance_party_accounting_profiles
       SET deleted_at = ?, deleted_by = ?, updated_at = ?, updated_by = ?, version = version + 1
       WHERE finance_tenant_id = ? AND organization_id = ? AND id = ?
         AND version = ? AND deleted_at IS NULL`,
      [record.now, record.userId, record.now, record.userId, record.financeTenantId,
        record.organizationId, record.id, record.expectedVersion],
    );
    return (result.meta?.changes ?? 0) > 0;
  }
}
