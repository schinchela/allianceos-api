import type {
  DirectTaxCalculationResult,
} from "../tax-calculator";

import type {
  DirectTaxCertificateResolutionResult,
} from "../certificate-engine";

import type {
  DirectTaxEffectiveRateResult,
} from "../effective-rate";

import type {
  DirectTaxPanResult,
} from "../pan-engine";

import type {
  DirectTaxRateResult,
} from "../rate";

import type {
  DirectTaxThresholdDefinition,
  DirectTaxThresholdResult,
} from "../entities";

export interface DirectTaxWithholdingComputationInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;

  transactionDate: string;
  transactionAmount: number;
  taxableAmount: number;

  sectionReference: string;
  withholdingCode: string;
  paymentNatureCode: string;

  taxDirection: "WITHHOLDING" | "COLLECTION";

  currencyCode: string;

  partyId?: string | null;
  partyName?: string | null;
  pan?: string | null;
  tan?: string | null;
  residency?: string | null;
  resident: boolean;
  isCompany?: boolean;

  threshold: DirectTaxThresholdDefinition;

  roundOff?: boolean;

  metadata?: Record<string, unknown>;
}

export interface DirectTaxWithholdingComputationResult {
  applicable: boolean;

  threshold: DirectTaxThresholdResult;
  rate: DirectTaxRateResult;
  pan: DirectTaxPanResult;
  certificate: DirectTaxCertificateResolutionResult;
  effectiveRate: DirectTaxEffectiveRateResult;
  calculation: DirectTaxCalculationResult;

  withholdingCode: string;
  paymentNatureCode: string;
  sectionReference: string;

  currencyCode: string;

  reason: string;

  metadata?: Record<string, unknown>;
}