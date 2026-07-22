export type DirectTaxThresholdType =
  | "NONE"
  | "SINGLE_TRANSACTION"
  | "AGGREGATE_FINANCIAL_YEAR"
  | "SINGLE_OR_AGGREGATE"
  | "CUSTOM";

export type DirectTaxThresholdStatus =
  | "NOT_APPLICABLE"
  | "BELOW_THRESHOLD"
  | "THRESHOLD_CROSSED"
  | "PARTIALLY_CROSSED"
  | "EXEMPT";

export interface DirectTaxThresholdDefinition {
  thresholdType: DirectTaxThresholdType;
  singleTransactionThreshold: number | null;
  aggregateFinancialYearThreshold: number | null;
  currencyCode: string;
  appliesOnGrossAmount: boolean;
  appliesOnTaxableAmount: boolean;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  metadata?: Record<string, unknown>;
}