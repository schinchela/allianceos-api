import type {
  ComplianceDecision,
} from "../../entities";

import type {
  TransportComplianceInput,
  TransportComplianceResult,
} from "../entities";

import {
  transportComplianceRegistry,
} from "../registry";

export class TransportComplianceService {
  async prepare(
    input: TransportComplianceInput,
  ): Promise<TransportComplianceResult> {
    const provider = transportComplianceRegistry.resolve(input);

    return provider.prepare(input);
  }

  async prepareDecision(
    input: TransportComplianceInput,
  ): Promise<ComplianceDecision<TransportComplianceResult>> {
    const result = await this.prepare(input);

    return {
      decision: result,
      legalBasis: {
        countryCode: result.countryCode,
        lawCode: result.lawCode,
        lawVersion: result.lawVersion,
        sectionReference: null,
        ruleReference: result.providerCode,
        notificationReference: null,
        circularReference: null,
        caseLawReference: null,
      },
      confidence: result.status === "FAILED" ? 60 : 90,
      explanation: result.explanation,
      trace: [
        {
          step: 1,
          type: "FACT",
          code: "TRANSPORT_INPUT_EVALUATED",
          message: `Transport compliance input evaluated for ${input.documentNumber}.`,
        },
        {
          step: 2,
          type: result.status === "FAILED" ? "WARNING" : "RULE",
          code: result.providerCode,
          message: `Applied provider ${result.providerCode}.`,
        },
        {
          step: 3,
          type: "DECISION",
          code: `TRANSPORT_${result.status}`,
          message: `Transport compliance status determined as ${result.status}.`,
        },
      ],
      warnings: result.warnings.map((warning) => warning.message),
      metadata: result.metadata,
    };
  }

  listProviders() {
    return transportComplianceRegistry.list().map((provider) => provider.info);
  }
}