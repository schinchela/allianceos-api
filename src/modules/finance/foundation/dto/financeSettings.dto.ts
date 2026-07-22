import type { FinanceRecordStatus } from "../types/financeFoundation.types";

export interface UpdateFinanceSettingsDto {
  baseCurrency?: string | null;
  currencySymbol?: string | null;
  countryCode?: string | null;
  timezone?: string | null;
  locale?: string | null;
  dateFormat?: string | null;
  accountingStandard?: string | null;
  decimalPrecision?: number | null;
  financialYearStartMonth?: number | null;
  financialYearStartDay?: number | null;
  defaultNumberLength?: number | null;
  voucherNumberResetPolicy?: string | null;
  allowNegativeCash?: boolean;
  allowManualVoucherNumber?: boolean;
  requireApprovalBeforePosting?: boolean;
  status?: FinanceRecordStatus;
}