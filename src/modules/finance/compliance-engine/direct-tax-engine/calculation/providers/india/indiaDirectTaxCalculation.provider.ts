/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * indiaDirectTaxCalculation.provider.ts
 *
 * Package:
 * DTX-019
 */

import type {
  DirectTaxCalculationInput,
  DirectTaxCalculationProvider,
  DirectTaxCalculationProviderInfo,
  DirectTaxCalculationResult,
} from "../directTaxCalculation.provider";

function getTaxableAmount(
  input: DirectTaxCalculationInput,
): number {
  const thresholdTaxableAmount =
    input.threshold?.metadata?.thresholdResult;

  if (
    thresholdTaxableAmount &&
    typeof thresholdTaxableAmount === "object" &&
    "taxableAmount" in thresholdTaxableAmount &&
    typeof thresholdTaxableAmount.taxableAmount === "number"
  ) {
    return thresholdTaxableAmount.taxableAmount;
  }

  return input.input.lines.reduce(
    (total: number, line) =>
      total + line.taxableAmount,
    0,
  );
}

export class IndiaDirectTaxCalculationProvider
  implements DirectTaxCalculationProvider
{
  readonly info: DirectTaxCalculationProviderInfo = {
    providerCode:
      "INDIA_DIRECT_TAX_CALCULATION_2025",
    providerName:
      "India Direct Tax Calculation Provider",
    countryCode: "IN",
    lawCode: "INDIA_DIRECT_TAX",
    lawVersion: "2025",
    effectiveFrom: "2025-04-01",
    effectiveTo: null,
    priority: 100,
    enabled: true,
  };

  supports(
    input: DirectTaxCalculationInput,
  ): boolean {
    return (
      input.input.context.countryCode === "IN" &&
      input.input.context.lawCode ===
        "INDIA_DIRECT_TAX" &&
      input.input.context.lawVersion ===
        "2025"
    );
  }

  calculate(
    input: DirectTaxCalculationInput,
  ): DirectTaxCalculationResult {
    const taxableAmount =
      getTaxableAmount(input);

    if (
      !input.rate?.rateApplicable ||
      typeof input.rate.ratePercent !==
        "number"
    ) {
      return {
        status: "CALCULATION_NOT_APPLICABLE",
        calculationApplicable: false,
        taxableAmount,
        ratePercent: null,
        taxAmount: 0,
        currencyCode:
          input.input.currencyCode ?? null,
        reason:
          "Direct Tax calculation not applicable because no applicable rate was determined.",
        metadata: {
          providerCode:
            this.info.providerCode,
          packageCode: "DTX-019",
          classification:
            input.classification ?? null,
          threshold:
            input.threshold ?? null,
          rate: input.rate ?? null,
        },
      };
    }

    const taxAmount =
      Number(
        (
          taxableAmount *
          (input.rate.ratePercent / 100)
        ).toFixed(2),
      );

    return {
      status: "CALCULATED",
      calculationApplicable: true,
      taxableAmount,
      ratePercent:
        input.rate.ratePercent,
      taxAmount,
      currencyCode:
        input.input.currencyCode ?? null,
      reason:
        "Direct Tax amount calculated using applicable configured rate.",
      metadata: {
        providerCode:
          this.info.providerCode,
        packageCode: "DTX-019",
        classification:
          input.classification ?? null,
        threshold:
          input.threshold ?? null,
        rate: input.rate,
      },
    };
  }
}