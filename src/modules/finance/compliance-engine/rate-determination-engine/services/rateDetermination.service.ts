import type {
  ComplianceCalculationInput,
  ComplianceDecision,
} from "../../entities";

import type {
  RateDeterminationResult,
} from "../entities";

import {
  rateDeterminationRegistry,
} from "../registry";

export class RateDeterminationService {
  async determine(
    input: ComplianceCalculationInput,
  ): Promise<RateDeterminationResult> {
    const provider = rateDeterminationRegistry.resolve(input);

    return provider.determine(input);
  }

  async determineDecision(
    input: ComplianceCalculationInput,
  ): Promise<ComplianceDecision<RateDeterminationResult>> {
    const result = await this.determine(input);

    return {
      decision: result,
      legalBasis: {
        countryCode: result.countryCode,
        lawCode: result.lawCode,
        lawVersion: result.lawVersion,
        sectionReference: null,
        ruleReference: result.rateCode,
        notificationReference: result.source.notificationNumber,
        circularReference: null,
        caseLawReference: null,
      },
      confidence: 90,
      explanation: `${result.gstRate}% GST rate applied from ${result.source.notificationNumber}.`,
      trace: [
        {
          step: 1,
          type: "FACT",
          code: "RATE_ASSET_FOUND",
          message: `Rate asset ${result.rateCode} selected.`,
        },
        {
          step: 2,
          type: "RULE",
          code: "RATE_SOURCE",
          message: `Rate sourced from ${result.source.notificationNumber}.`,
        },
        {
          step: 3,
          type: "DECISION",
          code: "RATE_DETERMINED",
          message: `${result.gstRate}% GST rate determined.`,
        },
      ],
      warnings: [],
      metadata: result.metadata,
    };
  }

  listProviders() {
    return rateDeterminationRegistry.list().map((provider) => provider.info);
  }
}