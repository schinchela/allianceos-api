/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * Package:
 * DTX-030
 *
 * Canonical Legislative Repository
 */

import type {
  DirectTaxMechanism,
  DirectTaxPaymentNatureCode,
} from "../../../entities";

export type DirectTaxResidency =
  | "RESIDENT"
  | "NON_RESIDENT"
  | "BOTH";

export type DirectTaxReturnForm =
  | "24Q"
  | "26Q"
  | "27Q"
  | "27EQ"
  | "NONE";

export type DirectTaxStatementType =
  | "TDS"
  | "TCS"
  | "NONE";

export type IndiaDirectTaxRateStrategy =
  | "SLAB"
  | "FIXED"
  | "PAYER_CATEGORY"
  | "RECIPIENT_CATEGORY"
  | "TRANSACTION_CATEGORY"
  | "AVERAGE_RATE"
  | "PAN_DEFAULT"
  | "CERTIFICATE"
  | "TREATY";

export interface IndiaDirectTaxRateDefinition {

  strategy: string;

  ratePercent: number | null;

  description: string;

}

export interface IndiaDirectTaxThresholdDefinition {

  strategy: string;

  thresholdAmount: number | null;

  aggregateAmount: number | null;

  description: string;

}

export interface IndiaDirectTaxLegislativeRecord {

  //---------------------------------------
  // Identity
  //---------------------------------------

  withholdingCode: string;

  paymentNatureCode: DirectTaxPaymentNatureCode;

  taxMechanism: DirectTaxMechanism;

  //---------------------------------------
  // Legislative
  //---------------------------------------

  challanCode: string | null;

  sectionReference: string;

  subSectionReference: string | null;

  legacySectionReference: string | null;

  financeAct: string;

  legislativeDefinition: string;

  //---------------------------------------
  // Classification
  //---------------------------------------

  category: string;

  residency: DirectTaxResidency;

  payerTypes: string[];

  payeeTypes: string[];

  //---------------------------------------
  // Tax
  //---------------------------------------

  rate: IndiaDirectTaxRateDefinition;

  threshold: IndiaDirectTaxThresholdDefinition;

  //---------------------------------------
  // Compliance
  //---------------------------------------

  returnForm: DirectTaxReturnForm;

  statementType: DirectTaxStatementType;

  lowerCertificateAllowed: boolean;

  nilCertificateAllowed: boolean;

  panMandatory: boolean;

  tanMandatory: boolean;

  surchargeApplicable: boolean;

  cessApplicable: boolean;

  //---------------------------------------
  // Lifecycle
  //---------------------------------------

  effectiveFrom: string;

  effectiveTo: string | null;

  //---------------------------------------
  // Metadata
  //---------------------------------------

  notes?: string;

  metadata?: Record<string, unknown>;
}