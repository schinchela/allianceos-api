import type {
  ComplianceDecision,
} from "../../entities";

import type {
  ValuationInput,
  ValuationResult,
} from "../entities";

import {
  valuationRegistry,
} from "../registry";

export class ValuationService {
  async determine(input: ValuationInput): Promise<ValuationResult> {
    const provider = valuationRegistry.resolve(input);

    return provider.determine(input);
  }

  async determineDecision(
    input: ValuationInput,
  ): Promise<ComplianceDecision<ValuationResult>> {
    const result = await this.determine(input);

    return {
      decision: result,
      legalBasis: {
        countryCode: result.countryCode,
        lawCode: result.lawCode,
        lawVersion: result.lawVersion,
        sectionReference: result.sectionReference ?? null,
        ruleReference: result.valuationCode,
        notificationReference: null,
        circularReference: null,
        caseLawReference: null,
      },
      confidence: 90,
      explanation: result.explanation,
      trace: [
        {
          step: 1,
          type: "FACT",
          code: "BASE_AMOUNT",
          message: `Base amount is ${result.baseAmount}.`,
        },
        {
          step: 2,
          type: "RULE",
          code: "CGST_SECTION_15",
          message: "Applied CGST Act Section 15 valuation principles.",
        },
        {
          step: 3,
          type: "DECISION",
          code: "TAXABLE_VALUE_DETERMINED",
          message: `Taxable value determined as ${result.taxableValue}.`,
        },
      ],
      warnings: [],
      metadata: result.metadata,
    };
  }

  listProviders() {
    return valuationRegistry.list().map((provider) => provider.info);
  }
}