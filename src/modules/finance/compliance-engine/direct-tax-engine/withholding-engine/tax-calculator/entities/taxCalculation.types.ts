export interface DirectTaxCalculationInput {
  transactionAmount: number;

  taxableAmount: number;

  effectiveRatePercent: number;

  roundOff?: boolean;

  currencyCode: string;

  metadata?: Record<string, unknown>;
}