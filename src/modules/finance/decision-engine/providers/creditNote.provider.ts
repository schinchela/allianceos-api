import type {
  BusinessDecisionInput,
  DecisionPlan,
} from "../entities";
import { createDecisionInstruction } from "./decisionInstruction.factory";
import type { DecisionProvider } from "./decision.provider";

export class CreditNoteDecisionProvider implements DecisionProvider {
  readonly eventType = "CREDIT_NOTE_POSTED" as const;

  evaluate(input: BusinessDecisionInput): DecisionPlan {
    const settlements = Array.isArray(input.metadata?.settlements)
      ? input.metadata.settlements
      : [];

    const creditNoteType = input.metadata?.creditNoteType;

    const obligationType =
      creditNoteType === "VENDOR" ? "PAYABLE" : "RECEIVABLE";

    return {
      mandatoryInstructions: [
        createDecisionInstruction({
          action: "RAISE_OBLIGATION",
          targetEngine: "obligation-engine",
          mandatory: true,
          reason:
            creditNoteType === "VENDOR"
              ? "Vendor credit note creates a payable credit adjustment."
              : "Customer credit note creates a receivable credit adjustment.",
          payload: {
            organizationId: input.organizationId,
            financialYearId: input.financialYearId,
            ownerEngine: input.sourceEngine,
            ownerDocumentType: input.sourceDocumentType,
            ownerDocumentId: input.sourceDocumentId,
            sourceEngine: input.sourceEngine,
            sourceDocumentType: input.sourceDocumentType,
            sourceDocumentId: input.sourceDocumentId,
            obligationType,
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
                  reason:
                    creditNoteType === "VENDOR"
                      ? "Vendor credit note also settles selected payable obligations."
                      : "Customer credit note also settles selected receivable obligations.",
                  payload: {
                    organizationId: input.organizationId,
                    financialYearId: input.financialYearId,
                    ownerEngine: input.sourceEngine,
                    ownerDocumentType: input.sourceDocumentType,
                    ownerDocumentId: input.sourceDocumentId,
                    sourceEngine: input.sourceEngine,
                    sourceDocumentType: input.sourceDocumentType,
                    sourceDocumentId: input.sourceDocumentId,
                    settlementType:
                      creditNoteType === "VENDOR"
                        ? "PAYMENT"
                        : "RECEIPT",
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
          ? [
              creditNoteType === "VENDOR"
                ? "Vendor credit note posted without settlement requests."
                : "Customer credit note posted without settlement requests.",
            ]
          : [],

      metadata: {},
    };
  }
}