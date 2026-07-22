import type { OrganizationDefaultsStatus } from "../types/organizationDefaults.types";
export interface OrganizationDefaultsEntity {
  id: string; financeTenantId: string; organizationId: string; baseCurrencyCode: string; reportingCurrencyCode: string | null;
  defaultReceiptSettlementAccountId: string | null; defaultPaymentSettlementAccountId: string | null;
  defaultPaymentMethodId: string | null; defaultPaymentTermCode: string | null;
  receivableControlAccountId: string | null; payableControlAccountId: string | null;
  advanceReceivedAccountId: string | null; advancePaidAccountId: string | null;
  roundOffAccountId: string | null; exchangeGainAccountId: string | null; exchangeLossAccountId: string | null;
  bankChargesAccountId: string | null; suspenseAccountId: string | null; retainedEarningsAccountId: string | null;
  currentYearResultAccountId: string | null; outputCgstAccountId: string | null; outputSgstAccountId: string | null;
  outputIgstAccountId: string | null; outputUtgstAccountId: string | null; outputCessAccountId: string | null; postingTolerance: number; settlementTolerance: number;
  metadata: Record<string, unknown> | null; status: OrganizationDefaultsStatus;
  createdAt: string; createdBy: string | null; updatedAt: string; updatedBy: string | null;
  deletedAt: string | null; deletedBy: string | null; version: number;
}
export interface OrganizationDefaultsRow {
  id: string; finance_tenant_id: string; organization_id: string; base_currency_code: string; reporting_currency_code: string | null;
  default_receipt_settlement_account_id: string | null; default_payment_settlement_account_id: string | null;
  default_payment_method_id: string | null; default_payment_term_code: string | null;
  receivable_control_account_id: string | null; payable_control_account_id: string | null;
  advance_received_account_id: string | null; advance_paid_account_id: string | null;
  round_off_account_id: string | null; exchange_gain_account_id: string | null; exchange_loss_account_id: string | null;
  bank_charges_account_id: string | null; suspense_account_id: string | null; retained_earnings_account_id: string | null;
  current_year_result_account_id: string | null; output_cgst_account_id: string | null; output_sgst_account_id: string | null;
  output_igst_account_id: string | null; output_utgst_account_id: string | null; output_cess_account_id: string | null; posting_tolerance: number; settlement_tolerance: number;
  metadata_json: string | null; status: OrganizationDefaultsStatus; created_at: string; created_by: string | null;
  updated_at: string; updated_by: string | null; deleted_at: string | null; deleted_by: string | null; version: number;
}
function parseMetadata(value: string | null): Record<string, unknown> | null { if(!value)return null; try{const p:unknown=JSON.parse(value);return typeof p==="object"&&p!==null&&!Array.isArray(p)?p as Record<string,unknown>:null;}catch{return null;} }
export function mapOrganizationDefaultsRow(r: OrganizationDefaultsRow): OrganizationDefaultsEntity { return {
  id:r.id,financeTenantId:r.finance_tenant_id,organizationId:r.organization_id,baseCurrencyCode:r.base_currency_code,reportingCurrencyCode:r.reporting_currency_code,
  defaultReceiptSettlementAccountId:r.default_receipt_settlement_account_id,defaultPaymentSettlementAccountId:r.default_payment_settlement_account_id,
  defaultPaymentMethodId:r.default_payment_method_id,defaultPaymentTermCode:r.default_payment_term_code,
  receivableControlAccountId:r.receivable_control_account_id,payableControlAccountId:r.payable_control_account_id,
  advanceReceivedAccountId:r.advance_received_account_id,advancePaidAccountId:r.advance_paid_account_id,roundOffAccountId:r.round_off_account_id,
  exchangeGainAccountId:r.exchange_gain_account_id,exchangeLossAccountId:r.exchange_loss_account_id,bankChargesAccountId:r.bank_charges_account_id,
  suspenseAccountId:r.suspense_account_id,retainedEarningsAccountId:r.retained_earnings_account_id,currentYearResultAccountId:r.current_year_result_account_id,
  outputCgstAccountId:r.output_cgst_account_id,outputSgstAccountId:r.output_sgst_account_id,outputIgstAccountId:r.output_igst_account_id,
  outputUtgstAccountId:r.output_utgst_account_id,outputCessAccountId:r.output_cess_account_id,postingTolerance:r.posting_tolerance,settlementTolerance:r.settlement_tolerance,metadata:parseMetadata(r.metadata_json),status:r.status,
  createdAt:r.created_at,createdBy:r.created_by,updatedAt:r.updated_at,updatedBy:r.updated_by,deletedAt:r.deleted_at,deletedBy:r.deleted_by,version:r.version,
};}
