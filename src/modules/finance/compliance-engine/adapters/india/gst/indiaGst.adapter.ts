import type { ComplianceAdapter } from "../../compliance.adapter";
import type {
  ComplianceAdapterInfo,
  ComplianceCalculationInput,
  ComplianceCalculationResult,
  ComplianceLineResult,
  CompliancePostingImpact,
  ComplianceTaxComponent,
  ComplianceTaxTreatment,
} from "../../../entities";

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function isIntraState(input: ComplianceCalculationInput): boolean {
  const trustedSupplyType =
    input.metadata
      ?.trustedSupplyType;

  if (
    input.metadata
      ?.trustedStatutoryDetermination ===
      true
  ) {
    if (
      trustedSupplyType ===
      "INTRA_STATE" ||
      trustedSupplyType ===
      "UNION_TERRITORY"
    ) {
      return true;
    }

    if (
      trustedSupplyType ===
      "INTER_STATE"
    ) {
      return false;
    }
  }

  const source =
    input.sourceStateCode ??
    input.supplier?.stateCode ??
    null;

  const destination =
    input.destinationStateCode ??
    input.placeOfSupplyStateCode ??
    input.recipient?.stateCode ??
    null;

  return !!source && !!destination && source === destination;
}

function treatmentForLine(input: ComplianceCalculationInput): ComplianceTaxTreatment {
  if (input.transactionType === "EXPORT") {
    return "ZERO_RATED";
  }

  return "TAXABLE";
}

export class IndiaGstAdapter implements ComplianceAdapter {
  readonly info: ComplianceAdapterInfo = {
    adapterCode: "INDIA_GST_2017",
    countryCode: "IN",
    lawCode: "INDIA_GST",
    lawVersion: "2017",
    domains: ["INDIRECT_TAX"],
    effectiveFrom: "2017-07-01",
    effectiveTo: null,
    description: "India GST adapter for CGST/SGST/IGST calculation.",
  };

  supports(input: ComplianceCalculationInput): boolean {
    return (
      input.context.countryCode === "IN" &&
      input.context.lawCode === "INDIA_GST" &&
      input.domain === "INDIRECT_TAX"
    );
  }

  async calculate(
    input: ComplianceCalculationInput
  ): Promise<ComplianceCalculationResult> {
    const intraState = isIntraState(input);

    const lines: ComplianceLineResult[] = input.lines.map((line) => {
      const taxableAmount = round2(Number(line.taxableAmount || 0));
      const rate = Number(line.taxRate ?? 18);
      const treatment = line.taxTreatment ?? treatmentForLine(input);

      if (treatment !== "TAXABLE" && treatment !== "REVERSE_CHARGE") {
        return {
          lineId: line.lineId ?? null,
          taxableAmount,
          totalTaxAmount: 0,
          grossAmount: taxableAmount,
          treatment,
          components: [],
          metadata: {
            intraState,
          },
        };
      }

      const components: ComplianceTaxComponent[] = [];

      if (intraState) {
        const halfRate = rate / 2;
        const halfTax = round2((taxableAmount * halfRate) / 100);

        components.push(
          {
            componentCode: "CGST",
            componentName: "Central GST",
            rate: halfRate,
            taxableAmount,
            taxAmount: halfTax,
            postingAccountRole:
              input.taxDirection === "OUTPUT" ? "OUTPUT_CGST" : "INPUT_CGST",
          },
          {
            componentCode: "SGST",
            componentName: "State GST",
            rate: halfRate,
            taxableAmount,
            taxAmount: halfTax,
            postingAccountRole:
              input.taxDirection === "OUTPUT" ? "OUTPUT_SGST" : "INPUT_SGST",
          }
        );
      } else {
        const tax = round2((taxableAmount * rate) / 100);

        components.push({
          componentCode: "IGST",
          componentName: "Integrated GST",
          rate,
          taxableAmount,
          taxAmount: tax,
          postingAccountRole:
            input.taxDirection === "OUTPUT" ? "OUTPUT_IGST" : "INPUT_IGST",
        });
      }

      const totalTaxAmount = round2(
        components.reduce((sum, component) => sum + component.taxAmount, 0)
      );

      return {
        lineId: line.lineId ?? null,
        taxableAmount,
        totalTaxAmount,
        grossAmount: round2(taxableAmount + totalTaxAmount),
        treatment,
        components,
        metadata: {
          intraState,
          rate,
        },
      };
    });

    const postingImpacts: CompliancePostingImpact[] = [];

    for (const line of lines) {
      for (const component of line.components) {
        postingImpacts.push({
          impactType: input.taxDirection === "OUTPUT" ? "CREDIT" : "DEBIT",
          accountRole: component.postingAccountRole ?? component.componentCode,
          amount: component.taxAmount,
          lineId: line.lineId ?? null,
          componentCode: component.componentCode,
          narration: component.componentName,
        });
      }
    }

    return {
      adapterCode: this.info.adapterCode,
      countryCode: "IN",
      lawCode: "INDIA_GST",
      lawVersion: "2017",
      transactionType: input.transactionType,
      totalTaxableAmount: round2(
        lines.reduce((sum, line) => sum + line.taxableAmount, 0)
      ),
      totalTaxAmount: round2(
        lines.reduce((sum, line) => sum + line.totalTaxAmount, 0)
      ),
      totalGrossAmount: round2(
        lines.reduce((sum, line) => sum + line.grossAmount, 0)
      ),
      lines,
      postingImpacts,
      returnMappings: [],
      warnings: [],
      metadata: {
        intraState,
      },
    };
  }
}