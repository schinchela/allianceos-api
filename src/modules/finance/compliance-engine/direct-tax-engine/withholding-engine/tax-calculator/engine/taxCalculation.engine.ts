import type {
  DirectTaxCalculationInput,
  DirectTaxCalculationResult,
} from "../entities";

export class DirectTaxCalculationEngine {
  calculate(
    input: DirectTaxCalculationInput,
  ): DirectTaxCalculationResult {
    const taxAmount =
      input.taxableAmount *
      (input.effectiveRatePercent / 100);

    const roundedTaxAmount =
      input.roundOff === false
        ? taxAmount
        : Math.round(taxAmount);

    return {
      taxableAmount:
        input.taxableAmount,

      ratePercent:
        input.effectiveRatePercent,

      taxAmount,

      roundedTaxAmount,

      currencyCode:
        input.currencyCode,

      roundingApplied:
        input.roundOff !== false,

      metadata:
        input.metadata,
    };
  }
}