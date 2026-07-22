import type {
  ComplianceDecision,
} from "../../entities";

import type {
  EInvoiceInput,
  EInvoiceResult,
} from "../entities";

import {
  eInvoiceRegistry,
} from "../registry";

export class EInvoiceService {
  async prepare(input: EInvoiceInput): Promise<EInvoiceResult> {
    const provider = eInvoiceRegistry.resolve(input);

    return provider.prepare(input);
  }

  async prepareDecision(
    input: EInvoiceInput,
  ): Promise<ComplianceDecision<EInvoiceResult>> {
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
          code: "EINVOICE_INPUT_EVALUATED",
          message: `e-Invoice input evaluated for ${input.invoiceNumber}.`,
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
          code: `EINVOICE_${result.status}`,
          message: `e-Invoice status determined as ${result.status}.`,
        },
      ],
      warnings: result.warnings.map((warning) => warning.message),
      metadata: result.metadata,
    };
  }

  listProviders() {
    return eInvoiceRegistry.list().map((provider) => provider.info);
  }
}