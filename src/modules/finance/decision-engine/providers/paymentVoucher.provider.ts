import type {
  BusinessDecisionInput,
  DecisionPlan,
} from "../entities";
import { createDecisionInstruction } from "./decisionInstruction.factory";
import type { DecisionProvider } from "./decision.provider";

export class PaymentVoucherDecisionProvider implements DecisionProvider {
  readonly eventType = "PAYMENT_VOUCHER_POSTED" as const;

  evaluate(input: BusinessDecisionInput): DecisionPlan {
  const settlements = Array.isArray(input.metadata?.settlements)
    ? input.metadata.settlements
    : [];

  const hasManualSettlements = settlements.length > 0;

  return {
    mandatoryInstructions: [
      createDecisionInstruction({
        action: "CREATE_SETTLEMENT",
        targetEngine: "settlement-engine",
        mandatory: hasManualSettlements,
        reason: hasManualSettlements
          ? "Payment settles selected payable obligations."
          : "Payment auto-allocates against open payable obligations using FIFO.",
        payload: {
          organizationId: input.organizationId,
          financialYearId: input.financialYearId,

          ownerEngine: input.sourceEngine,
          ownerDocumentType: input.sourceDocumentType,
          ownerDocumentId: input.sourceDocumentId,

          sourceEngine: input.sourceEngine,
          sourceDocumentType: input.sourceDocumentType,
          sourceDocumentId: input.sourceDocumentId,

          settlementType: "PAYMENT",

          matchingStrategy: hasManualSettlements
            ? "MANUAL"
            : "FIFO",

          partyId: input.partyId ?? undefined,
          accountId: input.accountId ?? undefined,

          settlementDate: input.documentDate,

          grossAmount: input.netAmount ?? input.grossAmount ?? 0,

          remarks: hasManualSettlements
            ? "Manual payment allocation."
            : "FIFO payment allocation.",

          matches: hasManualSettlements
            ? settlements.map((settlement: any) => ({
                obligationId: settlement.obligationId,
                allocatedAmount: settlement.amount,
                discountAmount: settlement.discountAmount,
                writeOffAmount: settlement.writeOffAmount,
                taxAdjustmentAmount:
                  settlement.taxAdjustmentAmount,
                exchangeDifferenceAmount:
                  settlement.exchangeDifferenceAmount,
                remarks: settlement.remarks,
              }))
            : [],
        },
      }),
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

    warnings: hasManualSettlements
      ? []
      : [
          "Payment posted without manual settlements; FIFO auto-allocation will be attempted.",
        ],

    metadata: {},
  };
}
}