import type {
  ValuationAdjustment,
  ValuationInput,
  ValuationResult,
  ValuationTraceStep,
} from "../entities";

import type {
  ValuationProvider,
  ValuationProviderInfo,
} from "./valuation.provider";

export class IndiaGstValuationProvider implements ValuationProvider {
  readonly info: ValuationProviderInfo = {
    providerCode: "INDIA_GST_VALUATION_2017",
    providerName: "India GST Valuation Provider",
    countryCode: "IN",
    lawCode: "INDIA_GST",
    lawVersion: "2017",
    effectiveFrom: "2017-07-01",
    effectiveTo: null,
    priority: 100,
    enabled: true,
  };

  supports(input: ValuationInput): boolean {
    return (
      input.countryCode === "IN" &&
      input.lawCode === "INDIA_GST" &&
      input.lawVersion === "2017"
    );
  }

  async determine(input: ValuationInput): Promise<ValuationResult> {
    const adjustments = input.adjustments ?? [];

    const additions: ValuationAdjustment[] = adjustments.filter(
      (adjustment) =>
        adjustment.includedInTaxableValue &&
        adjustment.amount > 0 &&
        !adjustment.adjustmentType.startsWith("LESS_"),
    );

    const deductions: ValuationAdjustment[] = adjustments.filter(
      (adjustment) =>
        adjustment.includedInTaxableValue &&
        adjustment.amount > 0 &&
        adjustment.adjustmentType.startsWith("LESS_"),
    );

    const additionTotal = additions.reduce(
      (sum, adjustment) => sum + adjustment.amount,
      0,
    );

    const deductionTotal = deductions.reduce(
      (sum, adjustment) => sum + adjustment.amount,
      0,
    );

    const taxableValue = Math.max(
      input.baseAmount + additionTotal - deductionTotal,
      0,
    );

    const trace: ValuationTraceStep[] = [
      {
        step: 1,
        type: "FACT",
        code: "BASE_AMOUNT",
        message: `Base transaction amount is ${input.baseAmount}.`,
      },
      {
        step: 2,
        type: "FACT",
        code: "VALUATION_ADDITIONS",
        message: `Includible additions total ${additionTotal}.`,
      },
      {
        step: 3,
        type: "FACT",
        code: "VALUATION_DEDUCTIONS",
        message: `Allowable deductions total ${deductionTotal}.`,
      },
      {
        step: 4,
        type: "RULE",
        code: "SECTION_15",
        message:
          "Applied CGST Act Section 15 valuation rule.",
      },
      {
        step: 5,
        type: "DECISION",
        code: "TAXABLE_VALUE",
        message: `Taxable value determined as ${taxableValue}.`,
      },
    ];

    return {
      valuationCode: "INDIA_GST_SECTION_15",
      valuationName: "India GST Section 15 Valuation",
      countryCode: input.countryCode,
      lawCode: input.lawCode,
      lawVersion: input.lawVersion,
      baseAmount: input.baseAmount,
      additions,
      deductions,
      taxableValue,
      sectionReference: "CGST Act, Section 15",
      explanation:
        "Taxable value determined under Section 15 using transaction value plus includible additions and less allowable deductions.",
      metadata: {
        additionTotal,
        deductionTotal,
        adjustmentCount: adjustments.length,
        additionsCount: additions.length,
        deductionsCount: deductions.length,
        ...input.metadata,
      },
      trace,
    };
  }
}