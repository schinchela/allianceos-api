import type {
  ComplianceDecision,
} from "../../entities";

import type {
  ReportingMappingInput,
  ReportingMappingResult,
} from "../entities";

import {
  reportingMappingRegistry,
} from "../registry";

export class ReportingMappingService {
  async determine(
    input: ReportingMappingInput,
  ): Promise<ReportingMappingResult> {
    const provider = reportingMappingRegistry.resolve(input);

    return provider.determine(input);
  }

  async determineDecision(
    input: ReportingMappingInput,
  ): Promise<ComplianceDecision<ReportingMappingResult>> {
    const result = await this.determine(input);

    return {
      decision: result,
      legalBasis: {
        countryCode: result.countryCode,
        lawCode: result.lawCode,
        lawVersion: result.lawVersion,
        sectionReference: null,
        ruleReference: result.mappingCode,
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
          code: "REPORTING_INPUT_EVALUATED",
          message: "Reporting mapping input evaluated.",
        },
        {
          step: 2,
          type: "RULE",
          code: "REPORTING_MAPPING_PROVIDER",
          message: `Applied ${result.mappingCode}.`,
        },
        {
          step: 3,
          type: "DECISION",
          code: "REPORTING_MAPPING_DETERMINED",
          message: `${result.mappings.length} reporting mapping line(s) determined.`,
        },
      ],
      warnings: [],
      metadata: result.metadata,
    };
  }

  listProviders() {
    return reportingMappingRegistry.list().map((provider) => provider.info);
  }
}