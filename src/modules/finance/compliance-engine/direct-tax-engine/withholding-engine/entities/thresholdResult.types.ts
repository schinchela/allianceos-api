import type {
  DirectTaxThresholdStatus,
  DirectTaxThresholdType,
} from "./threshold.types";

export interface DirectTaxThresholdResult {
  applicable: boolean;

  status: DirectTaxThresholdStatus;

  thresholdType: DirectTaxThresholdType;

  thresholdSatisfied: boolean;

  thresholdCrossed: boolean;

  thresholdAmount: number | null;

  aggregateAmount: number;

  currentTransactionAmount: number;

  amountSubjectToTax: number;

  amountAboveThreshold: number;

  currencyCode: string;

  reason: string;

  metadata?: Record<string, unknown>;
}