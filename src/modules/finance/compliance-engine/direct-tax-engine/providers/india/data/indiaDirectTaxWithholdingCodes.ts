/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * indiaDirectTaxWithholdingCodes.ts
 *
 * Aggregator:
 * Resident TDS + Non-Resident TDS + TCS
 */

import type {
  DirectTaxPaymentNatureCode,
} from "../../../entities";

import {
  indiaResidentTdsWithholdingCodes,
} from "./indiaResidentTdsWithholdingCodes";

import {
  indiaNonResidentTdsWithholdingCodes,
} from "./indiaNonResidentTdsWithholdingCodes";

import {
  indiaTcsCollectionCodes,
} from "./indiaTcsCollectionCodes";

export type IndiaDirectTaxThresholdStrategy =
  | "SLAB"
  | "NONE"
  | "PER_TRANSACTION"
  | "AGGREGATE"
  | "PER_TRANSACTION_OR_AGGREGATE"
  | "MONTHLY_OR_PART_MONTH"
  | "AGGREGATE_OR_STAMP_DUTY_VALUE"
  | "EXCESS_OVER_THRESHOLD";

export type IndiaDirectTaxRateStrategy =
  | "SLAB"
  | "FIXED"
  | "TREATY"
  | "AVERAGE_RATE"
  | "PAYER_CATEGORY"
  | "RECIPIENT_CATEGORY"
  | "TRANSACTION_CATEGORY"
  | "PAYEE_TYPE"
  | "PAYER_TYPE"
  | "RESIDENCY"
  | "CERTIFICATE"
  | "PAN_DEFAULT";

export type IndiaDirectTaxResidency =
  | "RESIDENT"
  | "NON_RESIDENT"
  | "BOTH";

export type IndiaDirectTaxReturnForm =
  | "24Q"
  | "26Q"
  | "27Q"
  | "27EQ"
  | "NONE";

export type IndiaDirectTaxStatementType =
  | "TDS"
  | "TCS"
  | "NONE";

export interface IndiaDirectTaxThresholdConfig {
  strategy: IndiaDirectTaxThresholdStrategy;
  thresholdAmount?: number | null;
  perTransactionAmount?: number | null;
  aggregateAmount?: number | null;
  monthlyAmount?: number | null;
  currencyCode: string;
  description: string;
}

export interface IndiaDirectTaxRateConfig {
  strategy: IndiaDirectTaxRateStrategy;
  ratePercent?: number | null;
  description: string;
}

export interface IndiaDirectTaxWithholdingCode {
  serialNumber: number;

  withholdingCode: string;
  paymentNatureCode: DirectTaxPaymentNatureCode;
  taxMechanism: "WITHHOLDING" | "COLLECTION";

  challanCode: string | null;
  sectionReference: string;
  subSectionReference: string | null;
  legacySectionReference: string | null;
  financeAct: string;
  legislativeDefinition: string;

  category: string;
  residency: IndiaDirectTaxResidency;
  payerTypes: string[];
  payeeTypes: string[];

  threshold: IndiaDirectTaxThresholdConfig;
  rate: IndiaDirectTaxRateConfig;

  returnForm: IndiaDirectTaxReturnForm;
  statementType: IndiaDirectTaxStatementType;

  lowerCertificateAllowed: boolean;
  nilCertificateAllowed: boolean;
  panMandatory: boolean;
  tanMandatory: boolean;
  surchargeApplicable: boolean;
  cessApplicable: boolean;

  effectiveFrom: string;
  effectiveTo: string | null;

  notes?: string;
  metadata?: Record<string, unknown>;
}

export const indiaDirectTaxWithholdingCodes: IndiaDirectTaxWithholdingCode[] = [
  ...indiaResidentTdsWithholdingCodes,
  ...indiaNonResidentTdsWithholdingCodes,
  ...indiaTcsCollectionCodes,
];

export function findIndiaDirectTaxWithholdingCodeByCode(
  withholdingCode: string,
): IndiaDirectTaxWithholdingCode | undefined {
  return indiaDirectTaxWithholdingCodes.find(
    (item) => item.withholdingCode === withholdingCode,
  );
}

export function findIndiaDirectTaxWithholdingCodesByPaymentNature(
  paymentNatureCode: DirectTaxPaymentNatureCode,
): IndiaDirectTaxWithholdingCode[] {
  return indiaDirectTaxWithholdingCodes.filter(
    (item) => item.paymentNatureCode === paymentNatureCode,
  );
}