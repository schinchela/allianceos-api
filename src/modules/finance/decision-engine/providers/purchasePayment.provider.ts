import type { DecisionProvider } from "./decision.provider";
import type { BusinessDecisionInput, DecisionPlan } from "../entities";
import { createDecisionInstruction } from "./decisionInstruction.factory";

export class PurchasePaymentDecisionProvider implements DecisionProvider {
  readonly eventType = "PURCHASE_PAYMENT_POSTED" as const;

  evaluate(input: BusinessDecisionInput): DecisionPlan {
    return {
      mandatoryInstructions: [
        // 1. Payables adjustment (business accounting effect)
        createDecisionInstruction({
          action: "ADJUST_OBLIGATION",
          targetEngine: "obligation-engine",
          mandatory: true,
          reason: "Reduce vendor payable on purchase payment posting.",
          payload: {
            obligationType: "PAYABLE",
            partyId: input.partyId ?? null,
            amount: input.netAmount ?? input.grossAmount ?? 0,
            adjustmentType: "DEBIT",
            sourceEngine: input.sourceEngine,
            sourceDocumentType: input.sourceDocumentType,
            sourceDocumentId: input.sourceDocumentId,
          },
        }),

        // 2. Accounting intent ONLY (no execution responsibility here)
        createDecisionInstruction({
          action: "CREATE_POSTING",
          targetEngine: "posting-engine",
          mandatory: true,
          reason: "Generate accounting posting for purchase payment.",
          payload: {
            sourceEngine: input.sourceEngine,
            sourceType: input.sourceDocumentType,
            sourceId: input.sourceDocumentId,

            organizationId: input.organizationId,
            financialYearId: input.financialYearId,

            postingDate: input.documentDate,
            accountingPeriodId: null,

            referenceNumber: input.sourceDocumentId,
            narration: "Purchase Payment",

            grossAmount: input.grossAmount ?? 0,
            netAmount: input.netAmount ?? 0,

            partyId: input.partyId ?? null,

            metadata: input.metadata ?? {},
          },
        }),
      ],

      optionalInstructions: [
        createDecisionInstruction({
          action: "CREATE_TIMELINE",
          targetEngine: "timeline-engine",
          mandatory: false,
          reason: "Audit trail for purchase payment",
          payload: {
            sourceEngine: input.sourceEngine,
            sourceDocumentType: input.sourceDocumentType,
            sourceDocumentId: input.sourceDocumentId,
          },
        }),

        createDecisionInstruction({
          action: "SEND_NOTIFICATION",
          targetEngine: "notification-engine",
          mandatory: false,
          reason: "Notify vendor about payment",
          payload: {
            partyId: input.partyId ?? null,
            sourceDocumentId: input.sourceDocumentId,
          },
        }),
      ],

      warnings: [],

      metadata: {
        lifecycleStage: "PAYABLE_SETTLEMENT",
      },
    };
  }
}