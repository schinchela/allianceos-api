import type {
  ComplianceDecision,
} from "../../entities";

import type {
  ItcEligibilityInput,
  ItcEligibilityResult,
} from "../entities";

import {
  itcEligibilityRegistry,
} from "../registry";

export class ItcEligibilityService {
  async determine(
    input: ItcEligibilityInput,
  ): Promise<ItcEligibilityResult> {
    const provider = itcEligibilityRegistry.resolve(input);

    return provider.determine(input);
  }

  async determineDecision(
    input: ItcEligibilityInput,
  ): Promise<ComplianceDecision<ItcEligibilityResult>> {
    const result = await this.determine(input);

    return {
      decision: result,
      legalBasis: {
        countryCode: result.countryCode,
        lawCode: result.lawCode,
        lawVersion: result.lawVersion,
        sectionReference: result.sectionReference ?? null,
        ruleReference: result.ruleReference ?? result.eligibilityCode,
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
          code: "ITC_INPUT_EVALUATED",
          message: `ITC input evaluated for tax amount ${input.taxAmount}.`,
        },
        {
          step: 2,
          type: "RULE",
          code: result.sectionReference ?? "ITC_RULE",
          message: result.sectionReference
            ? `Applied ${result.sectionReference}.`
            : "Applied ITC eligibility rules.",
        },
        {
          step: 3,
          type: "DECISION",
          code: result.eligibilityCode,
          message: `ITC status determined as ${result.status}.`,
        },
      ],
      warnings: [],
      metadata: result.metadata,
    };
  }

  listProviders() {
    return itcEligibilityRegistry.list().map((provider) => provider.info);
  }
}