import type { SettlementAccountDirection, SettlementAccountStatus, SettlementAccountType } from "../types/settlementAccounts.types";

export interface SettlementAccountEntity {
  id: string; financeTenantId: string; organizationId: string; code: string; name: string;
  description: string | null; accountType: SettlementAccountType; postingAccountId: string;
  currencyCode: string; direction: SettlementAccountDirection; defaultForReceipts: boolean;
  defaultForPayments: boolean; reconciliationRequired: boolean; clearingRequired: boolean;
  bankName: string | null; bankAccountName: string | null; bankAccountNumberLast4: string | null;
  ifscCode: string | null; swiftCode: string | null; walletProvider: string | null;
  compatiblePaymentMethodIds: string[]; metadata: Record<string, unknown> | null;
  status: SettlementAccountStatus; createdAt: string; createdBy: string | null; updatedAt: string;
  updatedBy: string | null; deletedAt: string | null; deletedBy: string | null; version: number;
}

export interface SettlementAccountRow {
  id: string; finance_tenant_id: string; organization_id: string; code: string; name: string;
  description: string | null; account_type: SettlementAccountType; posting_account_id: string;
  currency_code: string; direction: SettlementAccountDirection; default_for_receipts: number;
  default_for_payments: number; reconciliation_required: number; clearing_required: number;
  bank_name: string | null; bank_account_name: string | null; bank_account_number_last4: string | null;
  ifsc_code: string | null; swift_code: string | null; wallet_provider: string | null;
  compatible_payment_method_ids_json: string | null; metadata_json: string | null;
  status: SettlementAccountStatus; created_at: string; created_by: string | null; updated_at: string;
  updated_by: string | null; deleted_at: string | null; deleted_by: string | null; version: number;
}

function parseArray(value: string | null): string[] { if (!value) return []; try { const p: unknown = JSON.parse(value); return Array.isArray(p) ? p.filter((x): x is string => typeof x === "string") : []; } catch { return []; } }
function parseObject(value: string | null): Record<string, unknown> | null { if (!value) return null; try { const p: unknown = JSON.parse(value); return typeof p === "object" && p !== null && !Array.isArray(p) ? p as Record<string, unknown> : null; } catch { return null; } }

export function mapSettlementAccountRow(row: SettlementAccountRow): SettlementAccountEntity {
  return {
    id: row.id, financeTenantId: row.finance_tenant_id, organizationId: row.organization_id,
    code: row.code, name: row.name, description: row.description, accountType: row.account_type,
    postingAccountId: row.posting_account_id, currencyCode: row.currency_code, direction: row.direction,
    defaultForReceipts: row.default_for_receipts === 1, defaultForPayments: row.default_for_payments === 1,
    reconciliationRequired: row.reconciliation_required === 1, clearingRequired: row.clearing_required === 1,
    bankName: row.bank_name, bankAccountName: row.bank_account_name,
    bankAccountNumberLast4: row.bank_account_number_last4, ifscCode: row.ifsc_code,
    swiftCode: row.swift_code, walletProvider: row.wallet_provider,
    compatiblePaymentMethodIds: parseArray(row.compatible_payment_method_ids_json), metadata: parseObject(row.metadata_json),
    status: row.status, createdAt: row.created_at, createdBy: row.created_by, updatedAt: row.updated_at,
    updatedBy: row.updated_by, deletedAt: row.deleted_at, deletedBy: row.deleted_by, version: row.version,
  };
}
