import type {
  BusinessDecisionInput,
  DecisionPlan,
} from "../entities";
import { createDecisionInstruction } from "./decisionInstruction.factory";
import type { DecisionProvider } from "./decision.provider";

export class DebitNoteDecisionProvider implements DecisionProvider {
  readonly eventType = "DEBIT_NOTE_POSTED" as const;

  evaluate(input: BusinessDecisionInput): DecisionPlan {
    const settlements = Array.isArray(input.metadata?.settlements)
      ? input.metadata.settlements
      : [];

    return {
      mandatoryInstructions: [
        createDecisionInstruction({
          action: "RAISE_OBLIGATION",
          targetEngine: "obligation-engine",
          mandatory: true,
          reason: "Debit note increases a receivable obligation.",
          payload: {
            organizationId: input.organizationId,
            financialYearId: input.financialYearId,
            ownerEngine: input.sourceEngine,
            ownerDocumentType: input.sourceDocumentType,
            ownerDocumentId: input.sourceDocumentId,
            sourceEngine: input.sourceEngine,
            sourceDocumentType: input.sourceDocumentType,
            sourceDocumentId: input.sourceDocumentId,
            obligationType: "RECEIVABLE",
            partyId: input.partyId ?? undefined,
            accountId: input.accountId ?? undefined,
            documentDate: input.documentDate,
            dueDate: input.dueDate,
            originalAmount: input.netAmount ?? input.grossAmount ?? 0,
          },
        }),

        ...(
          settlements.length > 0
            ? [
                createDecisionInstruction({
                  action: "CREATE_SETTLEMENT",
                  targetEngine: "settlement-engine",
                  mandatory: true,
                  reason: "Debit note also settles selected obligations.",
                  payload: {
                    organizationId: input.organizationId,
                    financialYearId: input.financialYearId,
                    ownerEngine: input.sourceEngine,
                    ownerDocumentType: input.sourceDocumentType,
                    ownerDocumentId: input.sourceDocumentId,
                    sourceEngine: input.sourceEngine,
                    sourceDocumentType: input.sourceDocumentType,
                    sourceDocumentId: input.sourceDocumentId,
                    settlementType: "DEBIT_NOTE",
                    matchingStrategy: "MANUAL",
                    partyId: input.partyId ?? undefined,
                    accountId: input.accountId ?? undefined,
                    settlementDate: input.documentDate,
                    grossAmount: input.netAmount ?? input.grossAmount ?? 0,
                    matches: settlements.map((settlement: any) => ({
                      obligationId: settlement.obligationId,
                      allocatedAmount: settlement.amount,
                      discountAmount: settlement.discountAmount,
                      writeOffAmount: settlement.writeOffAmount,
                      taxAdjustmentAmount: settlement.taxAdjustmentAmount,
                      exchangeDifferenceAmount:
                        settlement.exchangeDifferenceAmount,
                      remarks: settlement.remarks,
                    })),
                  },
                }),
              ]
            : []
        ),
      ],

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

      warnings:
        settlements.length === 0
          ? ["Debit note posted without settlement requests."]
          : [],

      metadata: {},
    };
  }
}