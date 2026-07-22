import type { ComplianceDecision } from "../../entities";

export type ItcEligibilityStatus =
  | "ELIGIBLE"
  | "PARTIALLY_ELIGIBLE"
  | "BLOCKED"
  | "DEFERRED"
  | "REVERSAL_REQUIRED"
  | "NOT_APPLICABLE";

export interface ItcComponent {
  taxType: string;

  taxAmount: number;

  eligibleAmount: number;

  blockedAmount: number;

  deferredAmount: number;

  reversalAmount: number;
}

export interface ItcEligibilityInput {
  countryCode: string;

  lawCode: string;

  lawVersion: string;

  transactionDate: string;

  taxDirection: "INPUT" | "OUTPUT";

  taxAmount: number;

  taxComponents: ItcComponent[];

  recipientRegistered: boolean;

  supplierRegistered: boolean;

  hasValidTaxInvoice: boolean;

  usedForBusiness: boolean;

  businessUsePercentage: number;

  isBlockedCredit: boolean;

  blockedReason?: string | null;

  isReverseCharge: boolean;

  isImport: boolean;

  isCapitalGoods: boolean;

  isCommonCredit: boolean;

  paymentMadeWithin180Days: boolean;

  metadata?: Record<string, unknown>;
}

export interface ItcTraceStep {
  step: number;

  type: "FACT" | "RULE" | "DECISION";

  code: string;

  message: string;
}

export interface ItcEligibilityResult {
  eligibilityCode: string;

  eligibilityName: string;

  countryCode: string;

  lawCode: string;

  lawVersion: string;

  status: ItcEligibilityStatus;

  percentageEligible: number;

  claimableAmount: number;

  blockedAmount: number;

  deferredAmount: number;

  reversalAmount: number;

  components: ItcComponent[];

  sectionReference?: string | null;

  ruleReference?: string | null;

  explanation: string;

  trace: ItcTraceStep[];

  metadata: Record<string, unknown>;
}

export type ItcEligibilityDecision =
  ComplianceDecision<ItcEligibilityResult>;