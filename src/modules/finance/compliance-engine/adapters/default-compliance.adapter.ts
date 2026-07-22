import type { ComplianceAdapter } from "./compliance.adapter";
import type {
  ComplianceAdapterInfo,
  ComplianceCalculationInput,
  ComplianceCalculationResult,
  ComplianceLineResult,
} from "../entities";

export class DefaultComplianceAdapter implements ComplianceAdapter {
  readonly info: ComplianceAdapterInfo = {
    adapterCode: "GLOBAL_DEFAULT_NO_TAX",
    countryCode: "GLOBAL",
    lawCode: "GLOBAL_DEFAULT",
    lawVersion: "1.0",
    domains: ["INDIRECT_TAX", "DIRECT_TAX", "WITHHOLDING"],
    effectiveFrom: "1900-01-01",
    effectiveTo: null,
    description: "Default fallback compliance adapter with no tax impact.",
  };

  supports(_input: ComplianceCalculationInput): boolean {
    return true;
  }

  async calculate(
    input: ComplianceCalculationInput
  ): Promise<ComplianceCalculationResult> {
    const lines: ComplianceLineResult[] = input.lines.map((line) => {
      const taxableAmount = Number(line.taxableAmount || 0);

      return {
        lineId: line.lineId ?? null,
        taxableAmount,
        totalTaxAmount: 0,
        grossAmount: taxableAmount,
        components: [],
        treatment: line.taxTreatment ?? "NON_TAXABLE",
        metadata: {
          source: "DEFAULT_NO_TAX",
        },
      };
    });

    const totalTaxableAmount = lines.reduce(
      (sum, line) => sum + line.taxableAmount,
      0
    );

    return {
      adapterCode: this.info.adapterCode,
      countryCode: input.context.countryCode,
      lawCode: input.context.lawCode,
      lawVersion: input.context.lawVersion,
      transactionType: input.transactionType,
      totalTaxableAmount,
      totalTaxAmount: 0,
      totalGrossAmount: totalTaxableAmount,
      lines,
      postingImpacts: [],
      returnMappings: [],
      warnings: ["Default compliance adapter used. No tax was calculated."],
      metadata: {
        adapter: this.info.adapterCode,
      },
    };
  }
}