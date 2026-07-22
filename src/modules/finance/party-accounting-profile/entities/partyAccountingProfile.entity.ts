import type {
  PartyAccountingProfileStatus,
  PartySettlementPreference,
} from "../types/partyAccountingProfile.types";

export interface PartyAccountingProfileEntity {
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
  status: PartyAccountingProfileStatus;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
  deletedAt: string | null;
  deletedBy: string | null;
  version: number;
}

export interface PartyAccountingProfileRow {
  id: string;
  finance_tenant_id: string;
  organization_id: string;
  party_id: string;
  receivable_control_account_id: string | null;
  payable_control_account_id: string | null;
  advance_received_account_id: string | null;
  advance_paid_account_id: string | null;
  deposit_account_id: string | null;
  retention_receivable_account_id: string | null;
  retention_payable_account_id: string | null;
  default_currency: string;
  payment_terms_code: string | null;
  credit_limit: number;
  credit_days: number;
  settlement_preference: PartySettlementPreference;
  withholding_applicable: number;
  tax_applicable: number;
  compliance_metadata_json: string | null;
  status: PartyAccountingProfileStatus;
  created_at: string;
  created_by: string | null;
  updated_at: string;
  updated_by: string | null;
  deleted_at: string | null;
  deleted_by: string | null;
  version: number;
}

function parseMetadata(value: string | null): Record<string, unknown> | null {
  if (!value) return null;

  try {
    const parsed: unknown = JSON.parse(value);
    return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export function mapPartyAccountingProfileRow(
  row: PartyAccountingProfileRow,
): PartyAccountingProfileEntity {
  return {
    id: row.id,
    financeTenantId: row.finance_tenant_id,
    organizationId: row.organization_id,
    partyId: row.party_id,
    receivableControlAccountId: row.receivable_control_account_id,
    payableControlAccountId: row.payable_control_account_id,
    advanceReceivedAccountId: row.advance_received_account_id,
    advancePaidAccountId: row.advance_paid_account_id,
    depositAccountId: row.deposit_account_id,
    retentionReceivableAccountId: row.retention_receivable_account_id,
    retentionPayableAccountId: row.retention_payable_account_id,
    defaultCurrency: row.default_currency,
    paymentTermsCode: row.payment_terms_code,
    creditLimit: Number(row.credit_limit),
    creditDays: Number(row.credit_days),
    settlementPreference: row.settlement_preference,
    withholdingApplicable: row.withholding_applicable === 1,
    taxApplicable: row.tax_applicable === 1,
    complianceMetadata: parseMetadata(row.compliance_metadata_json),
    status: row.status,
    createdAt: row.created_at,
    createdBy: row.created_by,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
    deletedAt: row.deleted_at,
    deletedBy: row.deleted_by,
    version: Number(row.version),
  };
}
