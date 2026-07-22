export interface DirectTaxCalculationResult {
  taxableAmount: number;

  ratePercent: number;

  taxAmount: number;

  roundedTaxAmount: number;

  currencyCode: string;

  roundingApplied: boolean;

  metadata?: Record<string, unknown>;
}