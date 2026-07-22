import type { FinanceRecordStatus } from "../types/financeFoundation.types";

export interface FinanceSettingsEntity {
  id: string;
  financeTenantId: string;
  organizationId: string | null;
  baseCurrency: string;
  currencySymbol: string;
  countryCode: string;
  timezone: string;
  locale: string;
  dateFormat: string;
  accountingStandard: string;
  decimalPrecision: number;
  financialYearStartMonth: number;
  financialYearStartDay: number;
  defaultNumberLength: number;
  voucherNumberResetPolicy: string;
  allowNegativeCash: boolean;
  allowManualVoucherNumber: boolean;
  requireApprovalBeforePosting: boolean;
  status: FinanceRecordStatus;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
  deletedAt: string | null;
  deletedBy: string | null;
  version: number;
}

export interface FinanceSettingsRow {
  id: string;
  finance_tenant_id: string;
  organization_id: string | null;
  base_currency: string;
  currency_symbol: string;
  country_code: string;
  timezone: string;
  locale: string;
  date_format: string;
  accounting_standard: string;
  decimal_precision: number;
  financial_year_start_month: number;
  financial_year_start_day: number;
  default_number_length: number;
  voucher_number_reset_policy: string;
  allow_negative_cash: number;
  allow_manual_voucher_number: number;
  require_approval_before_posting: number;
  status: FinanceRecordStatus;
  created_at: string;
  created_by: string | null;
  updated_at: string;
  updated_by: string | null;
  deleted_at: string | null;
  deleted_by: string | null;
  version: number;
}

export function mapFinanceSettingsRow(row: FinanceSettingsRow): FinanceSettingsEntity {
  return {
    id: row.id,
    financeTenantId: row.finance_tenant_id,
    organizationId: row.organization_id,
    baseCurrency: row.base_currency,
    currencySymbol: row.currency_symbol,
    countryCode: row.country_code,
    timezone: row.timezone,
    locale: row.locale,
    dateFormat: row.date_format,
    accountingStandard: row.accounting_standard,
    decimalPrecision: row.decimal_precision,
    financialYearStartMonth: row.financial_year_start_month,
    financialYearStartDay: row.financial_year_start_day,
    defaultNumberLength: row.default_number_length,
    voucherNumberResetPolicy: row.voucher_number_reset_policy,
    allowNegativeCash: row.allow_negative_cash === 1,
    allowManualVoucherNumber: row.allow_manual_voucher_number === 1,
    requireApprovalBeforePosting: row.require_approval_before_posting === 1,
    status: row.status,
    createdAt: row.created_at,
    createdBy: row.created_by,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
    deletedAt: row.deleted_at,
    deletedBy: row.deleted_by,
    version: row.version,
  };
}