import type {
  BusinessDecisionInput,
  DecisionPlan,
} from "../entities";
import { createDecisionInstruction } from "./decisionInstruction.factory";
import type { DecisionProvider } from "./decision.provider";

export class SalesInvoiceDecisionProvider implements DecisionProvider {
  readonly eventType = "SALES_INVOICE_POSTED" as const;

  evaluate(input: BusinessDecisionInput): DecisionPlan {
    return {
      mandatoryInstructions: [
        createDecisionInstruction({
          action: "RAISE_OBLIGATION",
          targetEngine: "obligation-engine",
          mandatory: true,
          reason: "Raise customer receivable for posted sales invoice.",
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
            dueDate: input.dueDate ?? undefined,

            currencyCode: "INR",
            exchangeRate: 1,

            originalAmount: input.netAmount ?? input.grossAmount ?? 0,

            metadata: {
              grossAmount: input.grossAmount ?? 0,
              taxAmount: input.taxAmount ?? 0,
              netAmount: input.netAmount ?? 0,
              invoiceNumber: input.metadata?.invoiceNumber ?? null,
              billingMode: input.metadata?.billingMode ?? null,
            },
          },
        }),

        createDecisionInstruction({
          action: "CREATE_POSTING",
          targetEngine: "posting-engine",
          mandatory: true,
          reason: "Create accounting posting request for posted sales invoice.",
          payload: {
            organizationId: input.organizationId,
            financialYearId: input.financialYearId,

            sourceEngine: "FINANCE",
            sourceType: "SALES_INVOICE",
            sourceId: input.sourceDocumentId,

            postingDate: input.documentDate,
            accountingPeriodId: null,

            referenceNumber: input.metadata?.invoiceNumber ?? null,
            narration: "Sales Invoice",

            grossAmount: input.grossAmount ?? 0,
            taxAmount: input.taxAmount ?? 0,
            netAmount: input.netAmount ?? 0,

            partyId: input.partyId ?? undefined,

            metadata: input.metadata ?? {},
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

        createDecisionInstruction({
          action: "SEND_NOTIFICATION",
          targetEngine: "notification-engine",
          mandatory: false,
          reason: "Customer notification.",
          payload: {
            partyId: input.partyId ?? undefined,
            sourceDocumentType: input.sourceDocumentType,
            sourceDocumentId: input.sourceDocumentId,
          },
        }),
      ],

      warnings: [],

      metadata: {
        lifecycleStage: "OBLIGATION_AND_POSTING_REQUIRED",
      },
    };
  }
}