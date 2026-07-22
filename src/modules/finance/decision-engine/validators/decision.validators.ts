import type {
  BusinessDecisionInput,
  DecisionEventType,
} from "../entities";

const SUPPORTED_DECISION_EVENTS: DecisionEventType[] = [
  "SALES_INVOICE_POSTED",
  "SALES_QUOTATION_CREATED",
  "PURCHASE_INVOICE_POSTED",
  "RECEIPT_VOUCHER_POSTED",
  "PAYMENT_VOUCHER_POSTED",
  "CONTRA_VOUCHER_POSTED",
  "DEBIT_NOTE_POSTED",
  "CREDIT_NOTE_POSTED",
  "JOURNAL_VOUCHER_POSTED",
  "OPENING_BALANCE_POSTED",
  "CUSTOM",
];

export class DecisionValidator {
  static validateEvaluate(input: BusinessDecisionInput): void {
    if (!input.organizationId) throw new Error("Organization is required.");
    if (!input.financialYearId) throw new Error("Financial year is required.");
    if (!input.eventType) throw new Error("Event type is required.");
    if (!input.sourceEngine) throw new Error("Source engine is required.");
    if (!input.sourceDocumentType) throw new Error("Source document type is required.");
    if (!input.sourceDocumentId) throw new Error("Source document id is required.");
    if (!input.documentDate) throw new Error("Document date is required.");

    this.validateEventType(input.eventType);
  }

  static validateEventType(eventType: DecisionEventType): void {
    if (!SUPPORTED_DECISION_EVENTS.includes(eventType)) {
      throw new Error("Unsupported decision event type.");
    }
  }
}