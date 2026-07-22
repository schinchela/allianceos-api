export type IndiaStatutorySettlementRegime =
  | "DIRECT_TAX_TDS"
  | "DIRECT_TAX_TCS"
  | "GST"
  | "EPF"
  | "ESI"
  | "PROFESSIONAL_TAX"
  | "LABOUR_WELFARE_FUND"
  | "BOCW"
  | "INCOME_TAX_ADVANCE_TAX"
  | "INCOME_TAX_SELF_ASSESSMENT"
  | "INCOME_TAX_REGULAR_ASSESSMENT"
  | "STAMP_DUTY"
  | "REGISTRATION_FEE"
  | "CUSTOMS_DUTY"
  | "IMPORT_IGST"
  | "SEZ"
  | "OTHER";

export type IndiaStatutorySettlementAdapterCode =
  | "IN_DIRECT_TAX_TDS"
  | "IN_DIRECT_TAX_TCS"
  | "IN_GST"
  | "IN_EPF"
  | "IN_ESI"
  | "IN_PROFESSIONAL_TAX"
  | "IN_LABOUR_WELFARE_FUND"
  | "IN_BOCW"
  | "IN_INCOME_TAX_ADVANCE_TAX"
  | "IN_INCOME_TAX_SELF_ASSESSMENT"
  | "IN_INCOME_TAX_REGULAR_ASSESSMENT"
  | "IN_STAMP_DUTY"
  | "IN_REGISTRATION_FEE"
  | "IN_CUSTOMS_DUTY"
  | "IN_IMPORT_IGST"
  | "IN_SEZ"
  | "IN_OTHER";

export interface IndiaStatutorySettlementTaxonomy {
  countryCode: "IN";

  regime: IndiaStatutorySettlementRegime;

  adapterCode: IndiaStatutorySettlementAdapterCode;

  jurisdictionCode?: string | null;

  stateCode?: string | null;

  metadata?: Record<string, unknown>;
}