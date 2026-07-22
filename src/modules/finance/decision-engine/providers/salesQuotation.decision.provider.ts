import type {
  BusinessDecisionInput,
  DecisionPlan,
} from "../entities";
import { createDecisionInstruction } from "./decisionInstruction.factory";
import type { DecisionProvider } from "./decision.provider";

export class SalesQuotationDecisionProvider implements DecisionProvider {
  readonly eventType = "SALES_QUOTATION_CREATED" as const;

  evaluate(input: BusinessDecisionInput): DecisionPlan {
    return {
      mandatoryInstructions: [],

      optionalInstructions: [
        createDecisionInstruction({
          action: "CREATE_TIMELINE",
          targetEngine: "timeline-engine",
          mandatory: false,
          reason: "Timeline entry for sales quotation creation.",
          payload: {
            sourceEngine: input.sourceEngine,
            sourceDocumentType: input.sourceDocumentType,
            sourceDocumentId: input.sourceDocumentId,
            organizationId: input.organizationId,
            financialYearId: input.financialYearId,
            partyId: input.partyId ?? undefined,
            documentDate: input.documentDate,
            grossAmount: input.grossAmount ?? 0,
          },
        }),
      ],

      warnings: [
        "Sales quotation does not create receivable obligation or posting until accepted/converted/invoiced.",
      ],

      metadata: {
        lifecycleStage: "PRE_OBLIGATION",
      },
    };
  }
}