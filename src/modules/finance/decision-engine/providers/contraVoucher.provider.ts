import type {
  BusinessDecisionInput,
  DecisionPlan,
} from "../entities";
import { createDecisionInstruction } from "./decisionInstruction.factory";
import type { DecisionProvider } from "./decision.provider";

export class ContraVoucherDecisionProvider implements DecisionProvider {
  readonly eventType = "CONTRA_VOUCHER_POSTED" as const;

  evaluate(input: BusinessDecisionInput): DecisionPlan {
    return {
      mandatoryInstructions: [],

      optionalInstructions: [
        createDecisionInstruction({
          action: "CREATE_TIMELINE",
          targetEngine: "timeline-engine",
          mandatory: false,
          reason: "Timeline entry.",
          payload: {
            sourceEngine: input.sourceEngine,
            sourceDocumentType: input.sourceDocumentType,
            sourceDocumentId: input.sourceDocumentId,
          },
        }),
      ],

      warnings: [],

      metadata: {
        note: "Contra voucher does not create settlement or obligation in v1.",
      },
    };
  }
}