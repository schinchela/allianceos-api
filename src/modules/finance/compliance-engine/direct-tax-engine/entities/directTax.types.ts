/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * directTax.types.ts
 *
 * Package:
 * DTX-026
 */

import type {
  ComplianceCalculationInput,
} from "../../entities";

import type {
  DirectTaxProviderContext,
} from "./directTaxProviderContext.types";

import type {
  DirectTaxCalculationResult,
} from "../calculation";

import type {
  DirectTaxRateResult,
} from "../rate";

export type DirectTaxDecisionCode =
  | "DIRECT_TAX_APPLICABLE"
  | "NO_APPLICABLE_DIRECT_TAX_RULE";

export type DirectTaxNature =
  | "WITHHOLDING"
  | "COLLECTION"
  | "DIRECT_TAX"
  | "NONE";

export type DirectTaxMechanism =
  | "WITHHOLDING"
  | "COLLECTION";

export type DirectTaxPaymentNatureCode =
  | "PROFESSIONAL_SERVICES"
  | "TECHNICAL_SERVICES"
  | "CINEMATOGRAPHIC_ROYALTY"
  | "CALL_CENTRE_SERVICES"
  | "DIRECTOR_REMUNERATION_FEES_COMMISSION"
  | "CONTRACT_INDIVIDUAL_HUF"
  | "CONTRACT_OTHER_THAN_INDIVIDUAL_HUF"
  | "RENT_MACHINERY_PLANT_EQUIPMENT"
  | "RENT_OTHER_THAN_MACHINERY_PLANT_EQUIPMENT"
  | "INTEREST_OTHER_THAN_SECURITIES_SENIOR_CITIZEN"
  | "INTEREST_OTHER_THAN_SECURITIES_NON_SENIOR_CITIZEN"
  | "INTEREST_OTHER_THAN_SECURITIES_SPECIFIED_RECIPIENT"
  | "INTEREST_ON_SECURITIES"
  | "COMMISSION_INSURANCE"
  | "COMMISSION_OTHER_THAN_INSURANCE"
  | "LOTTERY_TICKET_COMMISSION"
  | "DIVIDEND"
  | "SALARY"
  | "PURCHASE_OF_GOODS"
  | "BENEFIT_OR_PERQUISITE"
  | "PARTNER_REMUNERATION_INTEREST"
  | "JDA_CONSIDERATION"
  | "LOTTERY_WINNINGS"
  | "ONLINE_GAMING_WINNINGS"
  | "HORSE_RACE_WINNINGS"
  | "ECOMMERCE_PARTICIPANT_PAYMENT"
  | "VIRTUAL_DIGITAL_ASSET_TRANSFER"
  | "IMMOVABLE_PROPERTY_TRANSFER"
  | "EMPLOYEE_ACCUMULATED_BALANCE"
  | "COMPULSORY_ACQUISITION_COMPENSATION"
  | "MUTUAL_FUND_UNITS_INCOME"
  | "BUSINESS_TRUST_INTEREST"
  | "BUSINESS_TRUST_DIVIDEND"
  | "BUSINESS_TRUST_REIT_RENT"
  | "INVESTMENT_FUND_INCOME"
  | "SECURITISATION_TRUST_INCOME"
  | "LIFE_INSURANCE_POLICY_PAYMENT"
  | "SPECIFIED_SENIOR_CITIZEN_BANK_PAYMENT"
  | "BENEFIT_OR_PERQUISITE_IN_KIND"
  | "VIRTUAL_DIGITAL_ASSET_TRANSFER_IN_KIND"
  | "LOTTERY_WINNINGS_IN_KIND"
  | "ONLINE_GAMING_WINNINGS_IN_KIND"
  | "CASH_WITHDRAWAL_COOPERATIVE_SOCIETY"
  | "SPORTS_ASSOCIATION_INCOME"
  | "SPORTSPERSON_INCOME"
  | "NON_RESIDENT_INTEREST"
  | "INFRASTRUCTURE_DEBT_FUND_INTEREST"
  | "LONG_TERM_INFRASTRUCTURE_BOND_INTEREST"
  | "RUPEE_DENOMINATED_BOND_INTEREST"
  | "MUTUAL_FUND_UNITS_INCOME_NON_RESIDENT"
  | "ROYALTY_NON_RESIDENT"
  | "FEES_FOR_TECHNICAL_SERVICES_NON_RESIDENT"
  | "DIVIDEND_NON_RESIDENT"
  | "BUSINESS_TRUST_INTEREST_NON_RESIDENT"
  | "BUSINESS_TRUST_DIVIDEND_NON_RESIDENT"
  | "BUSINESS_TRUST_REIT_RENT_NON_RESIDENT"
  | "INVESTMENT_FUND_INCOME_NON_RESIDENT"
  | "SECURITISATION_TRUST_INCOME_NON_RESIDENT"
  | "SECTION_208_UNITS_INCOME"
  | "SALE_OF_ALCOHOLIC_LIQUOR"
  | "SALE_OF_TENDU_LEAVES"
  | "SALE_OF_TIMBER_FOREST_LEASE"
  | "SALE_OF_TIMBER_OTHER_MODE"
  | "SALE_OF_OTHER_FOREST_PRODUCE"
  | "SALE_OF_SCRAP"
  | "SALE_OF_MINERALS"
  | "PARKING_LOT"
  | "TOLL_PLAZA"
  | "MINING_QUARRY"
  | "SALE_OF_MOTOR_VEHICLE"
  | "SALE_OF_WRIST_WATCH"
  | "SALE_OF_ART_PIECE"
  | "SALE_OF_COLLECTIBLES"
  | "SALE_OF_YACHT_HELICOPTER"
  | "SALE_OF_PAIR_OF_SUNGLASSES"
  | "SALE_OF_HANDBAG_PURSE"
  | "SALE_OF_PAIR_OF_SHOES"
  | "SALE_OF_SPORTSWEAR_AND_EQUIPMENT"
  | "SALE_OF_HORSE_FOR_RACING_POLO"
  | "SALE_OF_LUXURY_GOODS_OTHER"
  | "LRS_EDUCATION_MEDICAL_REMITTANCE"
  | "LRS_OTHER_REMITTANCE"
  | "OVERSEAS_TOUR_PACKAGE_UPTO_10_LAKH"
  | "OVERSEAS_TOUR_PACKAGE_ABOVE_10_LAKH"
  | "SALE_OF_GOODS_TCS"
  | "ECOMMERCE_OPERATOR"
  | "GDR_INCOME"
  | "FII_INCOME"
  | "IFSC_LISTED_LONG_TERM_BOND_INTEREST_PRE_2023"
  | "IFSC_LISTED_LONG_TERM_BOND_INTEREST_POST_2023"
  | "SECTION_208_UNITS_LONG_TERM_CAPITAL_GAIN"
  | "GDR_LONG_TERM_CAPITAL_GAIN"
  | "FII_SECURITIES_INCOME_20_PERCENT"
  | "FOREIGN_INSTITUTION_INTEREST"
  | "FII_SECURITIES_INCOME_10_PERCENT"
  | "OTHER_NON_RESIDENT_PAYMENT"
  | "UNKNOWN";

export type DirectTaxCategory =
  | "PROFESSIONAL_SERVICE"
  | "CONTRACT"
  | "RENT"
  | "INTEREST"
  | "CAPITAL_GAIN"
  | "INVESTMENT_FUND"
  | "INSURANCE"
  | "CASH_WITHDRAWAL"
  | "NON_RESIDENT"
  | "FOREIGN_COMPANY"
  | "FOREIGN_INSTITUTIONAL_INVESTOR"
  | "INFRASTRUCTURE_BOND"
  | "BUSINESS_TRUST"
  | "COMMISSION"
  | "TCS"
  | "SALE_OF_GOODS"
  | "REMITTANCE"
  | "TOUR_PACKAGE"
  | "FOREST_PRODUCE"
  | "MINERAL"
  | "MOTOR_VEHICLE"
  | "DIVIDEND"
  | "SALARY"
  | "GOODS_PURCHASE"
  | "WINNINGS"
  | "PROPERTY_TRANSFER"
  | "VIRTUAL_DIGITAL_ASSET"
  | "ECOMMERCE"
  | "BENEFIT_OR_PERQUISITE"
  | "PARTNER_PAYMENT"
  | "UNKNOWN";



export interface DirectTaxClassification {
  category: DirectTaxCategory;

  paymentNatureCode: DirectTaxPaymentNatureCode;

  withholdingCode: string;

  taxMechanism: DirectTaxMechanism;

  confidence: number;

    source: "INPUT_METADATA" | "RULE" | "DEFAULT";

  reason: string;

  

  metadata?: Record<string, unknown>;
}

export type DirectTaxThresholdStatus =
  | "NOT_EVALUATED"
  | "NO_THRESHOLD_CONFIGURED"
  | "THRESHOLD_NOT_APPLICABLE"
  | "THRESHOLD_APPLICABLE"
  | "THRESHOLD_EXCEEDED"
  | "THRESHOLD_NOT_EXCEEDED";

export interface DirectTaxThresholdResult {
  status: DirectTaxThresholdStatus;

  thresholdApplicable: boolean;

  thresholdExceeded: boolean;

  thresholdAmount?: number | null;

  transactionAmount: number;

  aggregateAmount?: number | null;

  currencyCode?: string | null;

  reason: string;

  metadata?: Record<string, unknown>;
}

export interface DirectTaxProviderInfo {
  providerCode: string;
  providerName: string;
  countryCode: string;
  lawCode: string;
  lawVersion: string;
  effectiveFrom: string;
  effectiveTo?: string | null;
  priority: number;
  enabled: boolean;
}

export interface DirectTaxResult {
  decisionCode: DirectTaxDecisionCode;

  applicable: boolean;

  taxNature: DirectTaxNature;

  withholdingRequired: boolean;

  collectionRequired: boolean;

  providerCode: string;

  countryCode: string;

  lawCode: string;

  lawVersion: string;

  classification?: DirectTaxClassification;

  threshold?: DirectTaxThresholdResult;

  rate?: DirectTaxRateResult;

  calculation?: DirectTaxCalculationResult;

  metadata?: Record<string, unknown>;
}

export interface DirectTaxProvider {
  readonly info: DirectTaxProviderInfo;

  supports(
    input: ComplianceCalculationInput,
  ): boolean;

  determine(
    input: ComplianceCalculationInput,
    context: DirectTaxProviderContext,
  ): Promise<DirectTaxResult>;
}

